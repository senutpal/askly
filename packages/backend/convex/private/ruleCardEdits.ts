import { v } from "convex/values";
import { auditActorFromIdentity } from "../lib/audit";
import { appError, ErrorCodes } from "../lib/errors";
import { authedMutation } from "../lib/functions";
import { requireDepartmentAccess } from "../lib/rbac";
import { findCardByKey } from "../lib/ruleCardStore";
import {
	assertValidAction,
	assertValidCardKey,
	assertValidDepartment,
	assertValidMatching,
	assertValidPriority,
	assertValidProvenance,
	assertValidTitle,
	type RuleCardContent,
} from "../lib/ruleCardValidation";
import {
	ruleCardActionValidator,
	ruleCardMatchingValidator,
	ruleCardProvenanceValidator,
	ruleCardVersionValidator,
} from "../lib/ruleCardValidators";
import { record } from "../system/audit";

export const createDraft = authedMutation({
	args: {
		cardKey: v.string(),
		title: v.string(),
		matching: ruleCardMatchingValidator,
		action: ruleCardActionValidator,
		priority: v.optional(v.number()),
		department: v.optional(v.string()),
		provenance: v.optional(ruleCardProvenanceValidator),
	},
	returns: ruleCardVersionValidator,
	handler: async (ctx, args) => {
		const cardKey = assertValidCardKey(args.cardKey);
		const existing = await findCardByKey(ctx.db, ctx.orgId, cardKey);
		if (existing)
			throw appError(ErrorCodes.CONFLICT, "Rule card already exists");

		const department = assertValidDepartment(args.department);
		const provenance = assertValidProvenance(args.provenance);
		const content: RuleCardContent = {
			title: assertValidTitle(args.title),
			matching: assertValidMatching(args.matching),
			action: assertValidAction(args.action),
			priority: assertValidPriority(args.priority ?? 0),
			...(department === undefined ? {} : { department }),
			...(provenance === undefined ? {} : { provenance }),
		};
		if (content.department !== undefined) {
			requireDepartmentAccess(ctx, content.department);
		}
		if (
			content.action.type === "escalate" &&
			content.action.department !== undefined
		) {
			requireDepartmentAccess(ctx, content.action.department);
		}

		const now = Date.now();
		const cardId = await ctx.db.insert("ruleCards", {
			organizationId: ctx.orgId,
			cardKey,
			createdBy: ctx.userId,
			createdAt: now,
			updatedBy: ctx.userId,
			updatedAt: now,
			latestVersionNumber: 1,
			...(content.department === undefined
				? {}
				: { department: content.department }),
		});
		const versionId = await ctx.db.insert("ruleCardVersions", {
			organizationId: ctx.orgId,
			ruleCardId: cardId,
			cardKey,
			versionNumber: 1,
			status: "draft",
			title: content.title,
			matching: content.matching,
			action: content.action,
			priority: content.priority,
			...(content.department === undefined
				? {}
				: { department: content.department }),
			...(content.provenance === undefined
				? {}
				: { provenance: content.provenance }),
			createdBy: ctx.userId,
			createdAt: now,
		});
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "ruleCard.create",
			actor: auditActorFromIdentity(ctx.identity),
			target: `ruleCard:${cardKey}`,
			metadata: { cardKey, versionNumber: 1, status: "draft" },
		});
		const version = await ctx.db.get(versionId);
		if (!version)
			throw appError(ErrorCodes.BAD_REQUEST, "failed to create draft");
		return version;
	},
});
