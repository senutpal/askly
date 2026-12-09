import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
	UNANSWERED_CONTRIBUTOR_LIMIT,
	UNANSWERED_ERASE_BATCH,
} from "./faqGaps";
import type { UnansweredContributor } from "./unansweredContributorTypes";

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
	const rows: UnansweredContributor[] = [];
	let cursor: number | undefined;
	for (;;) {
		const page = await ctx.db
			.query("unansweredQuestionContributors")
			.withIndex("by_question", (q) => {
				const base = q.eq("unansweredQuestionId", questionId);
				return cursor === undefined ? base : base.gt("_creationTime", cursor);
			})
			.order("asc")
			.take(UNANSWERED_CONTRIBUTOR_LIMIT);
		rows.push(...page);
		if (page.length < UNANSWERED_CONTRIBUTOR_LIMIT) return rows;
		const last = page[page.length - 1];
		if (!last) return rows;
		cursor = last._creationTime;
	}
};

export const sumTrackedContributors = async (
	ctx: MutationCtx,
	questionId: Id<"unansweredQuestions">,
): Promise<number> => {
	const contributors = await listContributors(ctx, questionId);
	let trackedSum = 0;
	for (const contributor of contributors) trackedSum += contributor.count;
	return trackedSum;
};

export const deleteQuestionContributors = async (
	ctx: MutationCtx,
	questionId: Id<"unansweredQuestions">,
): Promise<number> => {
	let deleted = 0;
	for (;;) {
		const rows = await ctx.db
			.query("unansweredQuestionContributors")
			.withIndex("by_question", (q) => q.eq("unansweredQuestionId", questionId))
			.take(UNANSWERED_ERASE_BATCH);
		if (rows.length === 0) return deleted;
		for (const row of rows) {
			await ctx.db.delete(row._id);
			deleted += 1;
		}
	}
};

export const recomputeUnansweredAggregate = async (
	ctx: MutationCtx,
	questionId: Id<"unansweredQuestions">,
	options?: { afterErasure?: boolean },
): Promise<{ deleted: boolean }> => {
	const question = await ctx.db.get(questionId);
	if (!question) return { deleted: false };

	const contributors = await listContributors(ctx, questionId);
	let untracked = Math.max(question.untrackedCount ?? 0, 0);
	let legacyAttribution = question.legacyAttribution === true;

	if (options?.afterErasure === true && untracked > 0) {
		untracked = 0;
		legacyAttribution = false;
	}

	if (contributors.length === 0 && untracked === 0) {
		await deleteQuestionContributors(ctx, questionId);
		await ctx.db.delete(questionId);
		return { deleted: true };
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
		untrackedCount: number;
		legacyAttribution: boolean;
	} = {
		count: trackedSum + untracked,
		untrackedCount: untracked,
		legacyAttribution,
	};
	if (ordered[0]) patch.question = ordered[0].question;
	if (contributors.length > 0) {
		patch.firstSeenAt = firstSeenAt;
		patch.lastSeenAt = lastSeenAt;
	}
	await ctx.db.patch(questionId, patch);
	return { deleted: false };
};
