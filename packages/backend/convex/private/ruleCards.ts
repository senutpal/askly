import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { appError, ErrorCodes } from "../lib/errors";
import { authedQuery } from "../lib/functions";
import { canAccessDepartment, requireDepartmentAccess } from "../lib/rbac";
import {
	cardStatus,
	effectivePublishedVersion,
	matchRuleCards,
} from "../lib/ruleCardMatching";
import { findCardByKey, listCards, listVersions } from "../lib/ruleCardStore";
import { assertValidCardKey } from "../lib/ruleCardValidation";
import {
	RULE_CARD_MATCH_LIMIT,
	RULE_CARD_QUESTION_MAX,
	type RuleCardSummary,
	type RuleCardVersion,
	ruleCardMatchValidator,
	ruleCardStatusValidator,
	ruleCardSummaryValidator,
	ruleCardVersionValidator,
} from "../lib/ruleCardValidators";

function summarize(
	card: {
		_id: Id<"ruleCards">;
		organizationId: string;
		cardKey: string;
		department?: string;
		createdBy: string;
		createdAt: number;
		updatedBy: string;
		updatedAt: number;
		latestVersionNumber: number;
	},
	versions: RuleCardVersion[],
): RuleCardSummary {
	const latest = versions.at(-1);
	const published = effectivePublishedVersion(versions);
	return {
		ruleCardId: card._id,
		organizationId: card.organizationId,
		cardKey: card.cardKey,
		...(card.department === undefined ? {} : { department: card.department }),
		status: cardStatus(versions),
		title: latest?.title ?? card.cardKey,
		priority: latest?.priority ?? 0,
		latestVersionNumber: card.latestVersionNumber,
		...(published === null
			? {}
			: { publishedVersionNumber: published.versionNumber }),
		createdBy: card.createdBy,
		createdAt: card.createdAt,
		updatedBy: card.updatedBy,
		updatedAt: card.updatedAt,
	};
}

export const list = authedQuery({
	args: {
		department: v.optional(v.string()),
		status: v.optional(ruleCardStatusValidator),
	},
	returns: v.array(ruleCardSummaryValidator),
	handler: async (ctx, args) => {
		const cards = await listCards(ctx.db, ctx.orgId);
		const summaries: RuleCardSummary[] = [];
		for (const card of cards) {
			const versions = await listVersions(ctx.db, card._id);
			const summary = summarize(card, versions);
			if (!canAccessDepartment(ctx, summary.department ?? null)) continue;
			if (args.department !== undefined) {
				if (summary.department !== args.department) continue;
			}
			if (args.status !== undefined && summary.status !== args.status) continue;
			summaries.push(summary);
		}
		summaries.sort((a, b) =>
			a.cardKey < b.cardKey ? -1 : a.cardKey > b.cardKey ? 1 : 0,
		);
		return summaries;
	},
});

export const get = authedQuery({
	args: { cardKey: v.string() },
	returns: v.union(ruleCardSummaryValidator, v.null()),
	handler: async (ctx, args) => {
		const cardKey = assertValidCardKey(args.cardKey);
		const card = await findCardByKey(ctx.db, ctx.orgId, cardKey);
		if (!card) return null;
		requireDepartmentAccess(ctx, card.department ?? null);
		const versions = await listVersions(ctx.db, card._id);
		return summarize(card, versions);
	},
});

export const versionHistory = authedQuery({
	args: { cardKey: v.string() },
	returns: v.array(ruleCardVersionValidator),
	handler: async (ctx, args) => {
		const cardKey = assertValidCardKey(args.cardKey);
		const card = await findCardByKey(ctx.db, ctx.orgId, cardKey);
		if (!card) throw appError(ErrorCodes.NOT_FOUND, "Rule card not found");
		requireDepartmentAccess(ctx, card.department ?? null);
		const versions = await listVersions(ctx.db, card._id);
		return versions.filter((version) =>
			canAccessDepartment(ctx, version.department ?? null),
		);
	},
});

export const match = authedQuery({
	args: {
		question: v.string(),
		department: v.optional(v.string()),
	},
	returns: v.array(ruleCardMatchValidator),
	handler: async (ctx, args) => {
		const question = args.question.trim();
		if (question.length === 0) return [];
		if (question.length > RULE_CARD_QUESTION_MAX) {
			throw appError(ErrorCodes.BAD_REQUEST, "question is too long");
		}
		const cards = await listCards(ctx.db, ctx.orgId);
		const versionsByCard = new Map<string, RuleCardVersion[]>();
		for (const card of cards) {
			versionsByCard.set(card._id, await listVersions(ctx.db, card._id));
		}
		const results = matchRuleCards(
			versionsByCard,
			{
				question,
				department: args.department ?? null,
			},
			Number.POSITIVE_INFINITY,
		);
		return results
			.filter((result) => canAccessDepartment(ctx, result.department ?? null))
			.slice(0, RULE_CARD_MATCH_LIMIT);
	},
});
