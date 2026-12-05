import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { UNANSWERED_CONTRIBUTOR_LIMIT } from "./faqGaps";

export interface ContributorTarget {
	organizationId: string;
	conversationId?: Id<"conversations">;
	threadId?: string;
}

export type UnansweredContributor = Doc<"unansweredQuestionContributors">;

export const contributorKeyOf = (
	conversationId: Id<"conversations"> | undefined,
	threadId: string | undefined,
): string | null => {
	if (threadId) return `thread:${threadId}`;
	if (conversationId) return `conversation:${conversationId}`;
	return null;
};

export const matchesContributorTarget = (
	row: Pick<
		UnansweredContributor,
		"organizationId" | "conversationId" | "threadId"
	>,
	target: ContributorTarget,
): boolean => {
	if (row.organizationId !== target.organizationId) return false;
	if (
		target.conversationId !== undefined &&
		row.conversationId === target.conversationId
	) {
		return true;
	}
	return target.threadId !== undefined && row.threadId === target.threadId;
};

export const matchesLegacyTarget = (
	row: Pick<
		Doc<"unansweredQuestions">,
		"organizationId" | "conversationId" | "threadId"
	>,
	target: ContributorTarget,
): boolean => {
	if (row.organizationId !== target.organizationId) return false;
	if (
		target.conversationId !== undefined &&
		row.conversationId === target.conversationId
	) {
		return true;
	}
	return target.threadId !== undefined && row.threadId === target.threadId;
};

const orderedContributors = (rows: UnansweredContributor[]) =>
	[...rows].sort(
		(a, b) =>
			b.lastSeenAt - a.lastSeenAt ||
			b.firstSeenAt - a.firstSeenAt ||
			a.contributorKey.localeCompare(b.contributorKey),
	);

export const listContributors = async (
	ctx: MutationCtx,
	questionId: Id<"unansweredQuestions">,
): Promise<UnansweredContributor[]> => {
	const rows = await ctx.db
		.query("unansweredQuestionContributors")
		.withIndex("by_question", (q) => q.eq("unansweredQuestionId", questionId))
		.take(UNANSWERED_CONTRIBUTOR_LIMIT + 1);
	return rows;
};

export const recomputeUnansweredAggregate = async (
	ctx: MutationCtx,
	questionId: Id<"unansweredQuestions">,
): Promise<void> => {
	const question = await ctx.db.get(questionId);
	if (!question) return;

	const contributors = await listContributors(ctx, questionId);
	const untracked = Math.max(question.untrackedCount ?? 0, 0);
	if (contributors.length === 0 && untracked === 0) {
		await deleteQuestionContributors(ctx, questionId);
		await ctx.db.delete(questionId);
		return;
	}

	let trackedSum = 0;
	let firstSeenAt = Number.POSITIVE_INFINITY;
	let lastSeenAt = Number.NEGATIVE_INFINITY;
	for (const contributor of contributors) {
		trackedSum += contributor.count;
		firstSeenAt = Math.min(firstSeenAt, contributor.firstSeenAt);
		lastSeenAt = Math.max(lastSeenAt, contributor.lastSeenAt);
	}

	const ordered = orderedContributors(contributors);
	const patch: {
		count: number;
		question?: string;
		firstSeenAt?: number;
		lastSeenAt?: number;
	} = { count: trackedSum + untracked };
	if (ordered[0]) patch.question = ordered[0].question;
	if (contributors.length > 0) {
		patch.firstSeenAt = firstSeenAt;
		patch.lastSeenAt = lastSeenAt;
	}
	await ctx.db.patch(questionId, patch);
};

export const deleteQuestionContributors = async (
	ctx: MutationCtx,
	questionId: Id<"unansweredQuestions">,
): Promise<number> => {
	const rows = await ctx.db
		.query("unansweredQuestionContributors")
		.withIndex("by_question", (q) => q.eq("unansweredQuestionId", questionId))
		.collect();
	for (const row of rows) {
		await ctx.db.delete(row._id);
	}
	return rows.length;
};

export const findTombstone = async (
	ctx: MutationCtx,
	organizationId: string,
	conversationId: Id<"conversations"> | undefined,
	threadId: string | undefined,
) => {
	if (conversationId !== undefined) {
		const byConversation = await ctx.db
			.query("erasedContributors")
			.withIndex("by_organization_and_conversation", (q) =>
				q
					.eq("organizationId", organizationId)
					.eq("conversationId", conversationId),
			)
			.first();
		if (byConversation) return byConversation;
	}
	if (threadId !== undefined) {
		const byThread = await ctx.db
			.query("erasedContributors")
			.withIndex("by_organization_and_thread", (q) =>
				q.eq("organizationId", organizationId).eq("threadId", threadId),
			)
			.first();
		if (byThread) return byThread;
	}
	return null;
};

export const isErasedContributor = async (
	ctx: MutationCtx,
	organizationId: string,
	conversationId: Id<"conversations"> | undefined,
	threadId: string | undefined,
): Promise<boolean> => {
	const tombstone = await findTombstone(
		ctx,
		organizationId,
		conversationId,
		threadId,
	);
	return tombstone !== null;
};

export interface ContributionInput {
	organizationId: string;
	question: string;
	normalizedQuestion: string;
	weekStart: number;
	seenAt: number;
	conversationId?: Id<"conversations">;
	threadId?: string;
	contributorKey: string;
}

export const applyContribution = async (
	ctx: MutationCtx,
	input: ContributionInput,
): Promise<void> => {
	const existing = await ctx.db
		.query("unansweredQuestions")
		.withIndex(
			"by_organization_id_and_normalized_question_and_week_start",
			(q) =>
				q
					.eq("organizationId", input.organizationId)
					.eq("normalizedQuestion", input.normalizedQuestion)
					.eq("weekStart", input.weekStart),
		)
		.first();

	let questionId: Id<"unansweredQuestions">;
	if (existing) {
		questionId = existing._id;
		if (existing.untrackedCount === undefined) {
			const trackedBefore = await listContributors(ctx, questionId);
			let trackedSum = 0;
			for (const contributor of trackedBefore) trackedSum += contributor.count;
			const untracked = Math.max(existing.count - trackedSum, 0);
			await ctx.db.patch(questionId, {
				untrackedCount: untracked,
				...(untracked > 0 ? { legacyAttribution: true } : {}),
			});
		}
	} else {
		questionId = await ctx.db.insert("unansweredQuestions", {
			organizationId: input.organizationId,
			question: input.question,
			normalizedQuestion: input.normalizedQuestion,
			weekStart: input.weekStart,
			count: 0,
			untrackedCount: 0,
			firstSeenAt: input.seenAt,
			lastSeenAt: input.seenAt,
		});
	}

	const contributor = await ctx.db
		.query("unansweredQuestionContributors")
		.withIndex("by_question_and_contributor", (q) =>
			q
				.eq("unansweredQuestionId", questionId)
				.eq("contributorKey", input.contributorKey),
		)
		.first();

	if (contributor) {
		await ctx.db.patch(contributor._id, {
			question: input.question,
			count: contributor.count + 1,
			lastSeenAt: input.seenAt,
			...(input.conversationId !== undefined
				? { conversationId: input.conversationId }
				: {}),
			...(input.threadId !== undefined ? { threadId: input.threadId } : {}),
		});
	} else {
		const tracked = await listContributors(ctx, questionId);
		if (tracked.length >= UNANSWERED_CONTRIBUTOR_LIMIT) return;
		await ctx.db.insert("unansweredQuestionContributors", {
			organizationId: input.organizationId,
			unansweredQuestionId: questionId,
			contributorKey: input.contributorKey,
			...(input.conversationId !== undefined
				? { conversationId: input.conversationId }
				: {}),
			...(input.threadId !== undefined ? { threadId: input.threadId } : {}),
			question: input.question,
			count: 1,
			firstSeenAt: input.seenAt,
			lastSeenAt: input.seenAt,
		});
	}

	await recomputeUnansweredAggregate(ctx, questionId);
};

export const writeErasedContributorTombstone = async (
	ctx: MutationCtx,
	target: ContributorTarget,
): Promise<void> => {
	if (target.conversationId === undefined && target.threadId === undefined) {
		return;
	}
	const existing = await findTombstone(
		ctx,
		target.organizationId,
		target.conversationId,
		target.threadId,
	);
	if (existing) return;
	await ctx.db.insert("erasedContributors", {
		organizationId: target.organizationId,
		...(target.conversationId !== undefined
			? { conversationId: target.conversationId }
			: {}),
		...(target.threadId !== undefined ? { threadId: target.threadId } : {}),
		erasedAt: Date.now(),
	});
};
