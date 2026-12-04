import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { findVoiceMerge, requireContactSession } from "../lib/voiceMergeStore";

export const getMergeStatus = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(
		v.object({
			conversationId: v.id("conversations"),
			threadId: v.string(),
			status: v.union(v.literal("merging"), v.literal("merged")),
			nextChunk: v.number(),
			chunkCount: v.number(),
			mergedMessages: v.number(),
		}),
		v.null(),
	),
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const merge = await findVoiceMerge(ctx, args.contactSessionId, args.callId);
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket
		) {
			return null;
		}
		return {
			conversationId: merge.conversationId,
			threadId: merge.threadId,
			status: merge.status,
			nextChunk: merge.nextChunk,
			chunkCount: merge.chunkCount,
			mergedMessages: merge.mergedMessages,
		};
	},
});
