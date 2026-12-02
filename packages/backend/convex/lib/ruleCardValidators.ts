import { type Infer, v } from "convex/values";

export const RULE_CARD_STATUSES = ["draft", "published", "archived"] as const;
export type RuleCardStatus = (typeof RULE_CARD_STATUSES)[number];
export const ruleCardStatusValidator = v.union(
	v.literal("draft"),
	v.literal("published"),
	v.literal("archived"),
);

export const RULE_CARD_ACTION_TYPES = ["answer", "escalate"] as const;
export type RuleCardActionType = (typeof RULE_CARD_ACTION_TYPES)[number];

export const ruleCardMatchingValidator = v.object({
	phrases: v.array(v.string()),
	keywordsAll: v.array(v.string()),
	keywordsNone: v.array(v.string()),
});
export type RuleCardMatching = Infer<typeof ruleCardMatchingValidator>;

export const ruleCardCitationValidator = v.object({
	id: v.string(),
	title: v.string(),
	snippet: v.optional(v.string()),
	url: v.optional(v.string()),
	sourceEntryId: v.optional(v.string()),
	sourceContentHash: v.optional(v.string()),
	sourceLastVerified: v.optional(v.number()),
});
export type RuleCardCitation = Infer<typeof ruleCardCitationValidator>;

export const ruleCardProvenanceValidator = v.object({
	source: v.optional(v.string()),
	sourceUrl: v.optional(v.string()),
	sourceEntryId: v.optional(v.string()),
	sourceContentHash: v.optional(v.string()),
	sourceTitle: v.optional(v.string()),
	note: v.optional(v.string()),
});
export type RuleCardProvenance = Infer<typeof ruleCardProvenanceValidator>;

export const ruleCardActionValidator = v.union(
	v.object({
		type: v.literal("answer"),
		answer: v.string(),
		citations: v.optional(v.array(ruleCardCitationValidator)),
	}),
	v.object({
		type: v.literal("escalate"),
		reason: v.optional(v.string()),
		department: v.optional(v.string()),
	}),
);
export type RuleCardAction = Infer<typeof ruleCardActionValidator>;

export const RULE_CARD_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const RULE_CARD_KEY_MAX = 64;
export const RULE_CARD_TITLE_MAX = 200;
export const RULE_CARD_ANSWER_MAX = 4000;
export const RULE_CARD_TEXT_MAX = 500;
export const RULE_CARD_LIST_MAX = 50;
export const RULE_CARD_QUESTION_MAX = 4000;
export const RULE_CARD_PRIORITY_MAX = 10000;
export const RULE_CARD_DEPARTMENT_MAX = 100;
export const RULE_CARD_MATCH_LIMIT = 100;

export const ruleCardVersionValidator = v.object({
	_id: v.string(),
	_creationTime: v.number(),
	organizationId: v.string(),
	ruleCardId: v.string(),
	cardKey: v.string(),
	versionNumber: v.number(),
	status: ruleCardStatusValidator,
	title: v.string(),
	matching: ruleCardMatchingValidator,
	action: ruleCardActionValidator,
	priority: v.number(),
	department: v.optional(v.string()),
	provenance: v.optional(ruleCardProvenanceValidator),
	createdBy: v.string(),
	createdAt: v.number(),
	publishedBy: v.optional(v.string()),
	publishedAt: v.optional(v.number()),
	archivedBy: v.optional(v.string()),
	archivedAt: v.optional(v.number()),
	restoredFromVersionNumber: v.optional(v.number()),
	restoredFromVersionId: v.optional(v.string()),
});
export type RuleCardVersion = Infer<typeof ruleCardVersionValidator>;

export const ruleCardSummaryValidator = v.object({
	ruleCardId: v.string(),
	organizationId: v.string(),
	cardKey: v.string(),
	department: v.optional(v.string()),
	status: ruleCardStatusValidator,
	title: v.string(),
	priority: v.number(),
	latestVersionNumber: v.number(),
	publishedVersionNumber: v.optional(v.number()),
	createdBy: v.string(),
	createdAt: v.number(),
	updatedBy: v.string(),
	updatedAt: v.number(),
});
export type RuleCardSummary = Infer<typeof ruleCardSummaryValidator>;

export const ruleCardMatchValidator = v.object({
	ruleCardId: v.string(),
	cardKey: v.string(),
	versionId: v.string(),
	versionNumber: v.number(),
	title: v.string(),
	priority: v.number(),
	department: v.optional(v.string()),
	action: ruleCardActionValidator,
	matchScore: v.number(),
	matchedBy: v.array(v.string()),
	citation: ruleCardCitationValidator,
	provenance: v.optional(ruleCardProvenanceValidator),
});
export type RuleCardMatch = Infer<typeof ruleCardMatchValidator>;
