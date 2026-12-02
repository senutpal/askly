import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
	ruleCardActionValidator,
	ruleCardMatchingValidator,
	ruleCardProvenanceValidator,
	ruleCardStatusValidator,
} from "./ruleCardValidators";

export const ruleCardTables = {
	ruleCards: defineTable({
		organizationId: v.string(),
		cardKey: v.string(),
		department: v.optional(v.string()),
		createdBy: v.string(),
		createdAt: v.number(),
		updatedBy: v.string(),
		updatedAt: v.number(),
		latestVersionNumber: v.number(),
	})
		.index("by_organization", ["organizationId"])
		.index("by_organization_and_key", ["organizationId", "cardKey"]),
	ruleCardVersions: defineTable({
		organizationId: v.string(),
		ruleCardId: v.id("ruleCards"),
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
	})
		.index("by_card", ["ruleCardId"])
		.index("by_card_and_version", ["ruleCardId", "versionNumber"])
		.index("by_organization", ["organizationId"])
		.index("by_organization_and_status", ["organizationId", "status"]),
};
