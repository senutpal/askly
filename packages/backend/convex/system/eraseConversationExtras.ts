import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { supportAgent } from "./ai/agents/supportAgent";

const HANDOFF_ERASE_BATCH = 16;
const CSAT_ERASE_BATCH = 16;
const UNANSWERED_PAGE_SIZE = 100;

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

const eraseUnansweredPage = async (
	ctx: MutationCtx,
	target: ExtrasTarget,
	cursor: string | null,
) => {
	const page = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_organization_id_and_week_start", (q) =>
			q.eq("organizationId", target.organizationId),
		)
		.paginate({ cursor, numItems: UNANSWERED_PAGE_SIZE });
	for (const row of page.page) {
		if (
			row.conversationId === target.conversationId ||
			row.threadId === target.threadId
		) {
			await ctx.db.delete(row._id);
		}
	}
	return page;
};

export const scheduleConversationExtrasErase = async (
	ctx: MutationCtx,
	conversation: {
		_id: Id<"conversations">;
		threadId: string;
		organizationId: string;
	},
) => {
	await ctx.scheduler.runAfter(
		0,
		internal.system.eraseConversationExtras.eraseConversationExtras,
		{
			conversationId: conversation._id,
			threadId: conversation.threadId,
			organizationId: conversation.organizationId,
		},
	);
};

export const eraseConversationExtras = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		threadId: v.string(),
		organizationId: v.string(),
		unansweredCursor: v.optional(v.union(v.string(), v.null())),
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
		const page = await eraseUnansweredPage(
			ctx,
			target,
			args.unansweredCursor ?? null,
		);
		if (!handoffDone || !csatDone || !page.isDone) {
			await ctx.scheduler.runAfter(
				0,
				internal.system.eraseConversationExtras.eraseConversationExtras,
				{
					conversationId: args.conversationId,
					threadId: args.threadId,
					organizationId: args.organizationId,
					unansweredCursor: page.isDone ? null : page.continueCursor,
				},
			);
			return null;
		}
		await supportAgent.deleteThreadAsync(ctx, { threadId: args.threadId });
		return null;
	},
});
