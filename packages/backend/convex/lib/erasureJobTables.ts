import { defineTable } from "convex/server";
import { v } from "convex/values";

export const erasureStages = [
	"voiceConversation",
	"extras",
	"voiceSession",
	"conversations",
] as const;

export type ErasureStage = (typeof erasureStages)[number];

export const erasureJobTables = {
	erasureJobs: defineTable({
		scope: v.union(v.literal("conversation"), v.literal("contactSession")),
		organizationId: v.string(),
		conversationId: v.optional(v.id("conversations")),
		threadId: v.optional(v.string()),
		contactSessionId: v.optional(v.id("contactSessions")),
		stages: v.array(
			v.union(
				v.literal("voiceConversation"),
				v.literal("extras"),
				v.literal("voiceSession"),
				v.literal("conversations"),
			),
		),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_conversation_id", ["conversationId"])
		.index("by_contact_session_id", ["contactSessionId"])
		.index("by_updated_at", ["updatedAt"]),
};
