import { v } from "convex/values";

export const analyticsRangeDaysValidator = v.union(
	v.literal(7),
	v.literal(30),
	v.literal(90),
);

export const analyticsCounterKindValidator = v.union(
	v.literal("intent"),
	v.literal("document"),
);

export const analyticsTotalsValidator = v.object({
	conversations: v.number(),
	messages: v.number(),
	answers: v.number(),
	escalations: v.number(),
	resolutions: v.number(),
});

export const analyticsSeriesPointValidator = v.object({
	day: v.number(),
	conversations: v.number(),
	messages: v.number(),
	answers: v.number(),
	escalations: v.number(),
	resolutions: v.number(),
});

export const analyticsCounterValidator = v.object({
	key: v.string(),
	label: v.string(),
	count: v.number(),
});

export const analyticsOverviewValidator = v.object({
	range: v.object({
		days: v.number(),
		start: v.number(),
		end: v.number(),
	}),
	totals: analyticsTotalsValidator,
	previousTotals: analyticsTotalsValidator,
	series: v.array(analyticsSeriesPointValidator),
	topIntents: v.array(analyticsCounterValidator),
	topDocuments: v.array(analyticsCounterValidator),
	generatedAt: v.number(),
});
