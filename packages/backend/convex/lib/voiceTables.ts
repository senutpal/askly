import { defineTable } from "convex/server";
import { v } from "convex/values";
import { answerLanguageValidator } from "./languageDetection";
import { voiceTranscriptEntryValidator } from "./voiceTranscript";

export const voiceTables = {
	voiceCallTickets: defineTable({
		ticket: v.string(),
		contactSessionId: v.id("contactSessions"),
		organizationId: v.string(),
		assistantId: v.string(),
		conversationId: v.optional(v.id("conversations")),
		callId: v.optional(v.string()),
		createdAt: v.number(),
		expiresAt: v.number(),
	})
		.index("by_ticket", ["ticket"])
		.index("by_contact_session_id", ["contactSessionId"])
		.index("by_expires_at", ["expiresAt"]),
	voiceMerges: defineTable({
		contactSessionId: v.id("contactSessions"),
		organizationId: v.string(),
		callId: v.string(),
		callTicket: v.optional(v.string()),
		conversationId: v.id("conversations"),
		threadId: v.string(),
		language: answerLanguageValidator,
		transcriptHash: v.string(),
		chunkHashes: v.array(v.string()),
		chunkCount: v.number(),
		nextChunk: v.number(),
		mergedMessages: v.number(),
		materializedChunks: v.optional(v.array(v.number())),
		status: v.union(
			v.literal("merging"),
			v.literal("merged"),
			v.literal("target_unavailable"),
		),
		failureReason: v.optional(v.string()),
		claimToken: v.string(),
		heartbeatAt: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_contact_session_id_and_call_id", ["contactSessionId", "callId"])
		.index("by_conversation_id", ["conversationId"])
		.index("by_updated_at", ["updatedAt"]),
	voiceMergeChunks: defineTable({
		mergeId: v.id("voiceMerges"),
		chunkIndex: v.number(),
		chunkHash: v.string(),
		entries: v.array(voiceTranscriptEntryValidator),
	}).index("by_merge_id_and_chunk_index", ["mergeId", "chunkIndex"]),
	voiceTranscripts: defineTable({
		conversationId: v.id("conversations"),
		threadId: v.string(),
		organizationId: v.string(),
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		mergeId: v.id("voiceMerges"),
		language: answerLanguageValidator,
		transcriptHash: v.string(),
		entries: v.array(voiceTranscriptEntryValidator),
		trust: v.literal("untrusted_voice"),
		source: v.literal("voice"),
		createdAt: v.number(),
	})
		.index("by_conversation_id", ["conversationId"])
		.index("by_contact_session_id", ["contactSessionId"])
		.index("by_thread_id", ["threadId"])
		.index("by_merge_id", ["mergeId"]),
};
