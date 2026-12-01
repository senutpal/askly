import { v } from "convex/values";
import { faqGapDigestValidator } from "../lib/faqGapValidators";
import { authedQuery } from "../lib/functions";

export const getLatestDigest = authedQuery({
	args: {},
	returns: v.union(faqGapDigestValidator, v.null()),
	handler: async (ctx) => {
		const digest = await ctx.db
			.query("faqGapDigests")
			.withIndex("by_organization_id_and_period_start", (q) =>
				q.eq("organizationId", ctx.orgId),
			)
			.order("desc")
			.first();

		if (!digest) return null;

		return {
			periodStart: digest.periodStart,
			periodEnd: digest.periodEnd,
			generatedAt: digest.generatedAt,
			items: digest.items,
		};
	},
});
