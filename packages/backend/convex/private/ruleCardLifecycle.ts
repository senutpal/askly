import { v } from "convex/values";
import type { MutationCtx } from "../_generated/server";
import { auditActorFromIdentity } from "../lib/audit";
import { appError, ErrorCodes } from "../lib/errors";
import { authedMutation } from "../lib/functions";
import { requireAdmin, requireDepartmentAccess } from "../lib/rbac";
import { appendVersion } from "../lib/ruleCardAppend";
import { effectivePublishedVersion } from "../lib/ruleCardMatching";
import { findCardByKey, listVersions } from "../lib/ruleCardStore";
import {
	assertValidAction,
	assertValidCardKey,
	assertValidDepartment,
	assertValidMatching,
	assertValidPriority,
	assertValidProvenance,
	assertValidTitle,
	type RuleCardContent,
	ruleCardContentEquals,
	versionContent,
} from "../lib/ruleCardValidation";
import {
	type RuleCardProvenance,
	ruleCardActionValidator,
	ruleCardMatchingValidator,
	ruleCardProvenanceValidator,
	ruleCardVersionValidator,
} from "../lib/ruleCardValidators";
import { record } from "../system/audit";

const badRequest = (message: string): never => {
	throw appError(ErrorCodes.BAD_REQUEST, message);
};

type RuleCardMutationCtx = MutationCtx & {
	orgId: string;
	userId: string;
	role: "admin" | "operator" | "viewer";
	department: string | null;
};

async function requireCard(ctx: RuleCardMutationCtx, cardKey: string) {
	const card = await findCardByKey(ctx.db, ctx.orgId, cardKey);
	if (!card) throw appError(ErrorCodes.NOT_FOUND, "Rule card not found");
	requireDepartmentAccess(ctx, card.department ?? null);
	return card;
}

export const updateDraft = authedMutation({
	args: {
		cardKey: v.string(),
		title: v.optional(v.string()),
		matching: v.optional(ruleCardMatchingValidator),
		action: v.optional(ruleCardActionValidator),
		priority: v.optional(v.number()),
		department: v.optional(v.union(v.string(), v.null())),
		provenance: v.optional(v.union(ruleCardProvenanceValidator, v.null())),
	},
	returns: ruleCardVersionValidator,
	handler: async (ctx, args) => {
		const cardKey = assertValidCardKey(args.cardKey);
		const card = await requireCard(ctx, cardKey);
		const versions = await listVersions(ctx.db, card._id);
		const latest = versions.at(-1);
		if (!latest) throw appError(ErrorCodes.NOT_FOUND, "Rule card not found");
		if (latest.status === "archived") {
			throw appError(
				ErrorCodes.CONFLICT,
				"rule card is archived; restore it first",
			);
		}

		const base = versionContent(latest);
		const hasAnyField =
			args.title !== undefined ||
			args.matching !== undefined ||
			args.action !== undefined ||
			args.priority !== undefined ||
			args.department !== undefined ||
			args.provenance !== undefined;
		if (!hasAnyField)
			badRequest("updateDraft requires at least one field to change");

		if (args.department === null && card.department !== undefined) {
			requireAdmin(ctx);
		}
		const nextDepartment =
			args.department === undefined
				? base.department
				: args.department === null
					? undefined
					: assertValidDepartment(args.department);
		const nextProvenance: RuleCardProvenance | undefined =
			args.provenance === undefined
				? base.provenance
				: args.provenance === null
					? undefined
					: assertValidProvenance(args.provenance);

		const next: RuleCardContent = {
			title:
				args.title === undefined ? base.title : assertValidTitle(args.title),
			matching:
				args.matching === undefined
					? base.matching
					: assertValidMatching(args.matching),
			action:
				args.action === undefined
					? base.action
					: assertValidAction(args.action),
			priority:
				args.priority === undefined
					? base.priority
					: assertValidPriority(args.priority),
			...(nextDepartment === undefined ? {} : { department: nextDepartment }),
			...(nextProvenance === undefined ? {} : { provenance: nextProvenance }),
		};
		if (ruleCardContentEquals(base, next)) {
			throw appError(ErrorCodes.CONFLICT, "updateDraft is a no-op");
		}
		if (next.department !== card.department) requireAdmin(ctx);
		if (next.department !== undefined)
			requireDepartmentAccess(ctx, next.department);
		if (
			next.action.type === "escalate" &&
			next.action.department !== undefined
		) {
			requireDepartmentAccess(ctx, next.action.department);
		}

		const versionNumber = card.latestVersionNumber + 1;
		const versionId = await appendVersion(ctx, card, versionNumber, {
			status: "draft",
			content: next,
		});
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "ruleCard.edit",
			actor: auditActorFromIdentity(ctx.identity),
			target: `ruleCard:${cardKey}`,
			before: JSON.stringify(base),
			after: JSON.stringify(next),
			metadata: { cardKey, versionNumber, status: "draft" },
		});
		const version = await ctx.db.get(versionId);
		if (!version)
			throw appError(ErrorCodes.BAD_REQUEST, "failed to update draft");
		return version;
	},
});

export const publish = authedMutation({
	args: { cardKey: v.string() },
	returns: ruleCardVersionValidator,
	handler: async (ctx, args) => {
		const cardKey = assertValidCardKey(args.cardKey);
		const card = await requireCard(ctx, cardKey);
		const versions = await listVersions(ctx.db, card._id);
		const latest = versions.at(-1);
		if (!latest || latest.status !== "draft") {
			throw appError(
				ErrorCodes.BAD_REQUEST,
				"publish requires a draft version",
			);
		}
		const content = versionContent(latest);
		const currentPublished = effectivePublishedVersion(versions);
		requireDepartmentAccess(ctx, content.department ?? null);
		if (
			content.action.type === "escalate" &&
			content.action.department !== undefined
		) {
			requireDepartmentAccess(ctx, content.action.department);
		}
		if (currentPublished) {
			requireDepartmentAccess(ctx, currentPublished.department ?? null);
		}
		if (
			currentPublished &&
			ruleCardContentEquals(versionContent(currentPublished), content)
		) {
			throw appError(ErrorCodes.CONFLICT, "publish is a no-op");
		}
		const versionNumber = card.latestVersionNumber + 1;
		const versionId = await appendVersion(ctx, card, versionNumber, {
			status: "published",
			content,
		});
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "ruleCard.publish",
			actor: auditActorFromIdentity(ctx.identity),
			target: `ruleCard:${cardKey}`,
			metadata: { cardKey, versionNumber, status: "published" },
		});
		const version = await ctx.db.get(versionId);
		if (!version) throw appError(ErrorCodes.BAD_REQUEST, "failed to publish");
		return version;
	},
});

export const archive = authedMutation({
	args: { cardKey: v.string() },
	returns: ruleCardVersionValidator,
	handler: async (ctx, args) => {
		const cardKey = assertValidCardKey(args.cardKey);
		const card = await requireCard(ctx, cardKey);
		const versions = await listVersions(ctx.db, card._id);
		const latest = versions.at(-1);
		if (!latest) throw appError(ErrorCodes.NOT_FOUND, "Rule card not found");
		if (latest.status === "archived") {
			throw appError(ErrorCodes.CONFLICT, "rule card is already archived");
		}
		const currentPublished = effectivePublishedVersion(versions);
		if (currentPublished) {
			requireDepartmentAccess(ctx, currentPublished.department ?? null);
		}
		const versionNumber = card.latestVersionNumber + 1;
		const versionId = await appendVersion(ctx, card, versionNumber, {
			status: "archived",
			content: versionContent(latest),
		});
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "ruleCard.archive",
			actor: auditActorFromIdentity(ctx.identity),
			target: `ruleCard:${cardKey}`,
			metadata: { cardKey, versionNumber, status: "archived" },
		});
		const version = await ctx.db.get(versionId);
		if (!version) throw appError(ErrorCodes.BAD_REQUEST, "failed to archive");
		return version;
	},
});

export const restore = authedMutation({
	args: { cardKey: v.string(), versionNumber: v.number() },
	returns: ruleCardVersionValidator,
	handler: async (ctx, args) => {
		const cardKey = assertValidCardKey(args.cardKey);
		const card = await requireCard(ctx, cardKey);
		if (!Number.isInteger(args.versionNumber) || args.versionNumber < 1) {
			throw appError(
				ErrorCodes.BAD_REQUEST,
				"versionNumber must be a positive integer",
			);
		}
		const versions = await listVersions(ctx.db, card._id);
		const source =
			versions.find(
				(version) => version.versionNumber === args.versionNumber,
			) ?? null;
		if (!source) throw appError(ErrorCodes.NOT_FOUND, "version not found");
		const latest = versions.at(-1);
		const restoredContent = versionContent(source);
		if (restoredContent.department !== card.department) requireAdmin(ctx);
		if (
			latest &&
			latest.status !== "archived" &&
			ruleCardContentEquals(versionContent(latest), restoredContent)
		) {
			throw appError(ErrorCodes.CONFLICT, "restore is a no-op");
		}
		if (restoredContent.department !== undefined) {
			requireDepartmentAccess(ctx, restoredContent.department);
		}
		if (
			restoredContent.action.type === "escalate" &&
			restoredContent.action.department !== undefined
		) {
			requireDepartmentAccess(ctx, restoredContent.action.department);
		}
		const versionNumber = card.latestVersionNumber + 1;
		const versionId = await appendVersion(ctx, card, versionNumber, {
			status: "draft",
			content: restoredContent,
			restoredFromVersionNumber: source.versionNumber,
			restoredFromVersionId: source._id,
		});
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "ruleCard.restore",
			actor: auditActorFromIdentity(ctx.identity),
			target: `ruleCard:${cardKey}`,
			metadata: {
				cardKey,
				versionNumber,
				status: "draft",
				restoredFromVersionNumber: source.versionNumber,
			},
		});
		const version = await ctx.db.get(versionId);
		if (!version) throw appError(ErrorCodes.BAD_REQUEST, "failed to restore");
		return version;
	},
});
