import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
	recomputeUnansweredAggregate,
	sumTrackedContributors,
} from "./unansweredContributorStore";
import { isErasedContributor } from "./unansweredContributorTombs";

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
	if (
		await isErasedContributor(
			ctx,
			input.organizationId,
			input.conversationId,
			input.threadId,
		)
	) {
		return;
	}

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
			const trackedSum = await sumTrackedContributors(ctx, questionId);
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
