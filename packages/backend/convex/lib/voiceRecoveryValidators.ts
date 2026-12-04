import { v } from "convex/values";

export const retryResultValidator = v.union(
	v.object({
		status: v.literal("merged"),
		conversationId: v.id("conversations"),
		threadId: v.string(),
		mergedMessages: v.number(),
	}),
	v.object({
		status: v.literal("in_progress"),
		nextChunk: v.number(),
		chunkCount: v.number(),
		materializedChunks: v.number(),
		mergedMessages: v.number(),
		partialInConversation: v.boolean(),
	}),
	v.object({ status: v.literal("target_unavailable"), reason: v.string() }),
);
