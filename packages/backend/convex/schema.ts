import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { auditEventFields } from "./lib/audit";
import { csatKindValidator, csatValueValidator } from "./lib/csatValidators";
import { documentRevisionSourceTypeValidator } from "./lib/documentRevisionValidators";
import { faqGapDigestItemValidator } from "./lib/faqGapValidators";
import { handoffCitationValidator } from "./lib/handoffPacketValidators";
import { operatorPresenceFields } from "./lib/operatorPresenceValidators";
import { proactiveTriggersValidator } from "./lib/proactiveTriggerValidators";
import { membershipFields } from "./lib/rbac";
import { sourceLinkHealthValidator } from "./lib/sourceLinkHealth";
import {
	aiSettingsFields,
	contactSessionFields,
	conversationStatusValidator,
	defaultSuggestionsValidator,
	embeddingConfigValidator,
	lastMessageValidator,
	pluginServiceValidator,
	providerFailureValidator,
	vapiSettingsValidator,
} from "./lib/validators";
import { webhookEventValidator } from "./lib/webhookEvents";
import { widgetThemingValidator } from "./lib/widgetThemingValidators";

export default defineSchema({
	widgetSettings: defineTable({
		organizationId: v.string(),
		greetMessage: v.string(),
		defaultSuggestions: defaultSuggestionsValidator,
		vapiSettings: vapiSettingsValidator,
		theming: v.optional(widgetThemingValidator),
		proactiveTriggers: v.optional(proactiveTriggersValidator),
		updatedAt: v.optional(v.number()),
	}).index("by_organization_id", ["organizationId"]),
	conversations: defineTable({
		threadId: v.string(),
		organizationId: v.string(),
		contactSessionId: v.id("contactSessions"),
		status: conversationStatusValidator,
		lastMessage: v.optional(lastMessageValidator),
		handoffAt: v.optional(v.number()),
		department: v.optional(v.string()),
	})
		.index("by_organization_id", ["organizationId"])
		.index("by_contact_session_id", ["contactSessionId"])
		.index("by_thread_id", ["threadId"])
		.index("by_status_and_organization_id", ["status", "organizationId"]),

	conversationStats: defineTable({
		organizationId: v.string(),
		unresolved: v.number(),
		escalated: v.number(),
		resolved: v.number(),
		approximate: v.optional(v.boolean()),
		updatedAt: v.number(),
	}).index("by_organization_id", ["organizationId"]),

	analyticsDaily: defineTable({
		organizationId: v.string(),
		day: v.number(),
		conversations: v.number(),
		messages: v.number(),
		answers: v.number(),
		escalations: v.number(),
		resolutions: v.number(),
		updatedAt: v.number(),
	}).index("by_organization_id_and_day", ["organizationId", "day"]),

	csatRatings: defineTable({
		organizationId: v.string(),
		contactSessionId: v.id("contactSessions"),
		conversationId: v.id("conversations"),
		kind: csatKindValidator,
		target: v.string(),
		value: csatValueValidator,
		day: v.number(),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_organization_and_conversation_and_kind_and_target", [
			"organizationId",
			"conversationId",
			"kind",
			"target",
		])
		.index("by_organization_and_day", ["organizationId", "day"]),

	analyticsCounters: defineTable({
		organizationId: v.string(),
		kind: v.union(v.literal("intent"), v.literal("document")),
		day: v.number(),
		key: v.string(),
		label: v.string(),
		count: v.number(),
		updatedAt: v.number(),
	}).index("by_organization_id_and_kind_and_day_and_key", [
		"organizationId",
		"kind",
		"day",
		"key",
	]),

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
	})
		.index("by_organization_id_and_week_start", ["organizationId", "weekStart"])
		.index("by_organization_id_and_normalized_question_and_week_start", [
			"organizationId",
			"normalizedQuestion",
			"weekStart",
		]),

	faqGapDigests: defineTable({
		organizationId: v.string(),
		periodStart: v.number(),
		periodEnd: v.number(),
		generatedAt: v.number(),
		items: v.array(faqGapDigestItemValidator),
	}).index("by_organization_id_and_period_start", [
		"organizationId",
		"periodStart",
	]),

	documentRevisions: defineTable({
		organizationId: v.string(),
		documentKey: v.string(),
		title: v.string(),
		sourceType: documentRevisionSourceTypeValidator,
		sourceUrl: v.optional(v.string()),
		previousContentHash: v.string(),
		contentHash: v.string(),
		entryId: v.string(),
		revisedAt: v.number(),
	}).index("by_organization_id_and_revised_at", [
		"organizationId",
		"revisedAt",
	]),

	contactSessions: defineTable(contactSessionFields)
		.index("by_organization_id", ["organizationId"])
		.index("by_expires_at", ["expiresAt"]),

	plugins: defineTable({
		organizationId: v.string(),
		service: pluginServiceValidator,
		secretContent: v.string(),
		iv: v.string(),
		authTag: v.string(),
		keyVersion: v.optional(v.string()),
		updatedAt: v.optional(v.number()),
	})
		.index("by_organization_id", ["organizationId"])
		.index("by_organization_id_and_service", ["organizationId", "service"])
		.index("by_service", ["service"]),
	aiSettings: defineTable(aiSettingsFields)
		.index("by_organization_id", ["organizationId"])
		.index("by_reembed_required", ["reembedRequired"]),

	reembedJobs: defineTable({
		organizationId: v.string(),
		source: embeddingConfigValidator,
		targetSignature: v.string(),
		cursor: v.union(v.string(), v.null()),
		processed: v.number(),
		failed: v.number(),
		attempts: v.number(),
		nextRunAt: v.number(),
		error: v.optional(v.string()),
	})
		.index("by_organization_id", ["organizationId"])
		.index("by_next_run_at", ["nextRunAt"]),
	crawlJobs: defineTable({
		organizationId: v.string(),
		url: v.string(),
		status: v.union(
			v.literal("pending"),
			v.literal("crawling"),
			v.literal("completed"),
			v.literal("failed"),
			v.literal("cancelled"),
		),
		maxDepth: v.number(),
		options: v.object({
			includeImages: v.boolean(),
			includePdfs: v.boolean(),
			includeText: v.boolean(),
		}),
		startedAt: v.number(),
		completedAt: v.optional(v.number()),
		error: v.optional(v.string()),
		pagesVisited: v.number(),
		resourcesFound: v.number(),
	})
		.index("by_organization_id", ["organizationId"])
		.index("by_status", ["status"])
		.index("by_organization_and_status", ["organizationId", "status"]),

	crawlResults: defineTable({
		jobId: v.id("crawlJobs"),
		url: v.string(),
		type: v.union(v.literal("text"), v.literal("image"), v.literal("pdf")),
		title: v.string(),
		description: v.optional(v.string()),
		size: v.optional(v.number()),
		contentHash: v.string(),
		selected: v.boolean(),
		addedToKnowledgeBase: v.boolean(),
		sourceUrl: v.string(),
		embeddingSignature: v.optional(v.string()),
		text: v.optional(v.string()),
		error: v.optional(v.string()),
	})
		.index("by_job_id", ["jobId"])
		.index("by_content_hash", ["contentHash"])
		.index("by_type", ["type"])
		.index("by_job_and_type", ["jobId", "type"]),

	rateLimits: defineTable({
		key: v.string(),
		windowStart: v.number(),
		count: v.number(),
	})
		.index("by_key", ["key"])
		.index("by_window_start", ["windowStart"]),

	messageRequests: defineTable({
		threadId: v.string(),
		key: v.string(),
		contactSessionId: v.id("contactSessions"),
		status: v.union(
			v.literal("pending"),
			v.literal("completed"),
			v.literal("failed"),
		),
		claimedAt: v.number(),
		promptOrder: v.optional(v.number()),
		failure: v.optional(providerFailureValidator),
	}).index("by_thread_and_key", ["threadId", "key"]),
	widgetChallenges: defineTable({
		organizationId: v.string(),
		token: v.string(),
		expiresAt: v.number(),
	})
		.index("by_token", ["token"])
		.index("by_expires_at", ["expiresAt"]),

	// biome-ignore format: keep schema within file-size budget
	sourceLinkHealth: defineTable({ organizationId: v.string(), url: v.string(), status: sourceLinkHealthValidator, httpStatus: v.optional(v.number()), error: v.optional(v.string()), lastCheckedAt: v.number(), lastOkAt: v.optional(v.number()) }).index("by_organization_id", ["organizationId"]).index("by_organization_and_url", ["organizationId", "url"]),

	handoffPackets: defineTable({
		organizationId: v.string(),
		conversationId: v.id("conversations"),
		threadId: v.string(),
		transcript: v.string(),
		intentKey: v.string(),
		intentLabel: v.string(),
		citations: v.array(handoffCitationValidator),
		draftReply: v.string(),
		draftEdited: v.optional(v.boolean()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_organization_id", ["organizationId"])
		.index("by_conversation_id", ["conversationId"])
		.index("by_thread_id", ["threadId"]),

	auditEvents: defineTable(auditEventFields).index("by_organization_id", [
		"organizationId",
	]),

	webhookEndpoints: defineTable({
		organizationId: v.string(),
		name: v.optional(v.string()),
		url: v.string(),
		secretContent: v.string(),
		iv: v.string(),
		authTag: v.string(),
		keyVersion: v.optional(v.string()),
		events: v.array(webhookEventValidator),
		active: v.boolean(),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_organization_id", ["organizationId"]),

	memberships: defineTable(membershipFields)
		.index("by_organization_id", ["organizationId"])
		.index("by_organization_and_user", ["organizationId", "userId"]),
	operatorPresence: defineTable(operatorPresenceFields)
		.index("by_organization_id", ["organizationId"])
		.index("by_organization_and_user", ["organizationId", "userId"]),
});
