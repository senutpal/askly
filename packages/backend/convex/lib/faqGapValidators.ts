import { v } from "convex/values";

export const faqGapDigestItemValidator = v.object({
	question: v.string(),
	count: v.number(),
	lastSeenAt: v.number(),
});

export const faqGapDigestValidator = v.object({
	periodStart: v.number(),
	periodEnd: v.number(),
	generatedAt: v.number(),
	items: v.array(faqGapDigestItemValidator),
});
