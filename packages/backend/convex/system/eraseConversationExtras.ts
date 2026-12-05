import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { supportAgent } from "./ai/agents/supportAgent";
import { completeErasureStage, touchErasureJob } from "./erasureJobs";

const HANDOFF_ERASE_BATCH = 16;
const CSAT_ERASE_BATCH = 16;
const UNANSWERED_ERASE_BATCH = 100;

interface ExtrasTarget {
	conversationId: Id<"conversations">;
	threadId: string;
	organizationId: string;
}

const eraseHandoffPage = async (ctx: MutationCtx, target: ExtrasTarget) => {
	const byConversation = await ctx.db
		.query("handoffPackets")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(HANDOFF_ERASE_BATCH);
	for (const packet of byConversation) {
		await ctx.db.delete(packet._id);
	}
	const byThread = await ctx.db
		.query("handoffPackets")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(HANDOFF_ERASE_BATCH);
	for (const packet of byThread) {
		await ctx.db.delete(packet._id);
	}
	const remainingConversation = await ctx.db
		.query("handoffPackets")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(1);
	const remainingThread = await ctx.db
		.query("handoffPackets")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(1);
	return remainingConversation.length === 0 && remainingThread.length === 0;
};

const eraseCsatPage = async (ctx: MutationCtx, target: ExtrasTarget) => {
	const index = "by_organization_and_conversation_and_kind_and_target" as const;
	const ratings = await ctx.db
		.query("csatRatings")
		.withIndex(index, (q) =>
			q
				.eq("organizationId", target.organizationId)
				.eq("conversationId", target.conversationId),
		)
		.take(CSAT_ERASE_BATCH);
	for (const rating of ratings) {
		await ctx.db.delete(rating._id);
	}
	const remaining = await ctx.db
		.query("csatRatings")
		.withIndex(index, (q) =>
			q
				.eq("organizationId", target.organizationId)
				.eq("conversationId", target.conversationId),
		)
		.take(1);
	return remaining.length === 0;
};

export const eraseUnansweredRow = async (
	ctx: MutationCtx,
	row: Doc<"unansweredQuestions">,
	target: ExtrasTarget,
) => {
	const matchesConversation = row.conversationId === target.conversationId;
	const matchesThread = row.threadId === target.threadId;
	if (!matchesConversation && !matchesThread) return;

	await ctx.db.delete(row._id);
};

export const eraseUnansweredPage = async (
	ctx: MutationCtx,
	target: ExtrasTarget,
): Promise<{ done: boolean; deleted: number }> => {
	const byConversation = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(UNANSWERED_ERASE_BATCH);
	for (const row of byConversation) {
		await eraseUnansweredRow(ctx, row, target);
	}

	const byThread = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(UNANSWERED_ERASE_BATCH);
	for (const row of byThread) {
		await eraseUnansweredRow(ctx, row, target);
	}

	const remainingConversation = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(1);
	const remainingThread = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(1);
	return {
		done: remainingConversation.length === 0 && remainingThread.length === 0,
		deleted: byConversation.length + byThread.length,
	};
};

export const eraseConversationExtras = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		threadId: v.string(),
		organizationId: v.string(),
		jobId: v.optional(v.id("erasureJobs")),
		scrubDigests: v.optional(v.boolean()),
		digestCursor: v.optional(v.number()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const target: ExtrasTarget = {
			conversationId: args.conversationId,
			threadId: args.threadId,
			organizationId: args.organizationId,
		};
		const handoffDone = await eraseHandoffPage(ctx, target);
		const csatDone = await eraseCsatPage(ctx, target);
		const unanswered = await eraseUnansweredPage(ctx, target);
		const scrubNeeded = args.scrubDigests === true || unanswered.deleted > 0;
		const continuation = {
			conversationId: args.conversationId,
			threadId: args.threadId,
			organizationId: args.organizationId,
			jobId: args.jobId,
			scrubDigests: scrubNeeded,
			digestCursor: args.digestCursor,
		};
		if (!handoffDone || !csatDone || !unanswered.done) {
			await touchErasureJob(ctx, args.jobId);
			await ctx.scheduler.runAfter(
				0,
				internal.system.eraseConversationExtras.eraseConversationExtras,
				continuation,
			);
			return null;
		}

		if (scrubNeeded) {
			const digestScrub = await ctx.runMutation(
				internal.system.faqGaps.scrubOrganizationDigests,
				{
					organizationId: target.organizationId,
					cursor: args.digestCursor,
				},
			);
			if (digestScrub.more && digestScrub.nextCursor !== null) {
				await touchErasureJob(ctx, args.jobId);
				await ctx.scheduler.runAfter(
					0,
					internal.system.eraseConversationExtras.eraseConversationExtras,
					{ ...continuation, digestCursor: digestScrub.nextCursor },
				);
				return null;
			}
		}

		await supportAgent.deleteThreadAsync(ctx, { threadId: args.threadId });
		if (args.jobId) {
			await completeErasureStage(ctx, args.jobId, "extras");
		}
		return null;
	},
});
