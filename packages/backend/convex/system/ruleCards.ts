import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { matchRuleCards } from "../lib/ruleCardMatching";
import { listCards, listVersions } from "../lib/ruleCardStore";
import type { RuleCardVersion } from "../lib/ruleCardValidators";
import { ruleCardMatchValidator } from "../lib/ruleCardValidators";

export const matchPublished = internalQuery({
	args: {
		organizationId: v.string(),
		question: v.string(),
		department: v.optional(v.union(v.string(), v.null())),
	},
	returns: v.array(ruleCardMatchValidator),
	handler: async (ctx, args) => {
		const question = args.question.trim();
		if (question.length === 0) return [];
		const cards = await listCards(ctx.db, args.organizationId);
		const versionsByCard = new Map<string, RuleCardVersion[]>();
		for (const card of cards) {
			versionsByCard.set(card._id, await listVersions(ctx.db, card._id));
		}
		return matchRuleCards(versionsByCard, {
			question,
			department: args.department ?? null,
		});
	},
});
