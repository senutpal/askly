import { v } from "convex/values";

export const recoveryValidator = v.object({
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
	v.object({
		status: v.literal("failed"),
		retryable: v.boolean(),
		reason: v.string(),
	}),
	v.object({ status: v.literal("target_unavailable"), reason: v.string() }),
);
