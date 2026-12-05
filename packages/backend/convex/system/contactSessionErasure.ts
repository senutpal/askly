import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import {
	beginContactSessionErasure,
	beginConversationErasure,
	completeErasureStage,
	touchErasureJob,
} from "./erasureJobs";

const CONVERSATION_ERASE_BATCH = 4;

export interface ContactSessionEraseProgress {
	done: boolean;
	conversations: number;
}

export const eraseContactSessionBatch = async (
	ctx: MutationCtx,
	contactSessionId: Id<"contactSessions">,
	jobId?: Id<"erasureJobs">,
): Promise<ContactSessionEraseProgress> => {
	const progress: ContactSessionEraseProgress = {
		done: true,
		conversations: 0,
	};
	const session = await ctx.db.get(contactSessionId);
	const activeJobId = session
		? await beginContactSessionErasure(ctx, session)
		: jobId;
	if (session) {
		await ctx.db.delete(session._id);
	}

	const conversations = await ctx.db
		.query("conversations")
		.withIndex("by_contact_session_id", (q) =>
			q.eq("contactSessionId", contactSessionId),
		)
		.take(CONVERSATION_ERASE_BATCH);
	for (const conversation of conversations) {
		await beginConversationErasure(ctx, conversation);
		await ctx.db.delete(conversation._id);
		progress.conversations += 1;
	}

	const remaining = await ctx.db
		.query("conversations")
		.withIndex("by_contact_session_id", (q) =>
			q.eq("contactSessionId", contactSessionId),
		)
		.take(1);
	if (remaining.length > 0) {
		progress.done = false;
		await touchErasureJob(ctx, activeJobId);
		await ctx.scheduler.runAfter(
			0,
			internal.system.contactSessionErasure.eraseContactSessionData,
			{ contactSessionId, jobId: activeJobId },
		);
		return progress;
	}

	if (activeJobId) {
		await completeErasureStage(ctx, activeJobId, "conversations");
	}
	return progress;
};

export const eraseContactSessionData = internalMutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		jobId: v.optional(v.id("erasureJobs")),
	},
	returns: v.object({ done: v.boolean(), conversations: v.number() }),
	handler: async (ctx, args) => {
		return await eraseContactSessionBatch(
			ctx,
			args.contactSessionId,
			args.jobId,
		);
	},
});
