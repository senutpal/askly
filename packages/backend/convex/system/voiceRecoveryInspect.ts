import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { findVoiceMerge, requireContactSession } from "../lib/voiceMergeStore";

const recoveryValidator = v.object({
	conversationId: v.id("conversations"),
	threadId: v.string(),
	status: v.union(
		v.literal("merging"),
		v.literal("merged"),
		v.literal("target_unavailable"),
	),
	nextChunk: v.number(),
	chunkCount: v.number(),
	materializedChunks: v.number(),
	mergedMessages: v.number(),
	failureReason: v.optional(v.string()),
	partialInConversation: v.boolean(),
});

export const inspectVoiceMerge = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(recoveryValidator, v.null()),
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const merge = await findVoiceMerge(ctx, session._id, args.callId);
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket
		) {
			return null;
		}
		const materializedChunks = merge.materializedChunks?.length ?? 0;
		const partialInConversation =
			merge.status === "merged" ||
			materializedChunks > 0 ||
			merge.mergedMessages > 0;
		return {
			conversationId: merge.conversationId,
			threadId: merge.threadId,
			status: merge.status,
			nextChunk: merge.nextChunk,
			chunkCount: merge.chunkCount,
			materializedChunks,
			mergedMessages: merge.mergedMessages,
			...(merge.failureReason ? { failureReason: merge.failureReason } : {}),
			partialInConversation,
		};
	},
});
