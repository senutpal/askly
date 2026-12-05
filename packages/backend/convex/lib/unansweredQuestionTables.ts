import { defineTable } from "convex/server";
import { v } from "convex/values";

export const unansweredQuestionTables = {
	unansweredQuestions: defineTable({
		organizationId: v.string(),
		question: v.string(),
		normalizedQuestion: v.string(),
		weekStart: v.number(),
		count: v.number(),
		firstSeenAt: v.number(),
		lastSeenAt: v.number(),
		threadId: v.optional(v.string()),
		conversationId: v.optional(v.id("conversations")),
		untrackedCount: v.optional(v.number()),
		legacyAttribution: v.optional(v.boolean()),
	})
		.index("by_organization_id_and_week_start", ["organizationId", "weekStart"])
		.index("by_organization_id_and_normalized_question_and_week_start", [
			"organizationId",
			"normalizedQuestion",
			"weekStart",
		])
		.index("by_conversation_id", ["conversationId"])
		.index("by_thread_id", ["threadId"]),

	unansweredQuestionContributors: defineTable({
		organizationId: v.string(),
		unansweredQuestionId: v.id("unansweredQuestions"),
		contributorKey: v.string(),
		conversationId: v.optional(v.id("conversations")),
		threadId: v.optional(v.string()),
		question: v.string(),
		count: v.number(),
		firstSeenAt: v.number(),
		lastSeenAt: v.number(),
	})
		.index("by_question", ["unansweredQuestionId"])
		.index("by_question_and_contributor", [
			"unansweredQuestionId",
			"contributorKey",
		])
		.index("by_conversation_id", ["conversationId"])
		.index("by_thread_id", ["threadId"])
		.index("by_organization_id", ["organizationId"]),

	erasedContributors: defineTable({
		organizationId: v.string(),
		conversationId: v.optional(v.id("conversations")),
		threadId: v.optional(v.string()),
		erasedAt: v.number(),
	})
		.index("by_conversation_id", ["conversationId"])
		.index("by_thread_id", ["threadId"])
		.index("by_organization_and_conversation", [
			"organizationId",
			"conversationId",
		])
		.index("by_organization_and_thread", ["organizationId", "threadId"]),
};
