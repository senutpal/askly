import type { AnalyticsMetricKey, AnalyticsRangeDays } from "./types";

export type AnalyticsRangeOption = {
	days: AnalyticsRangeDays;
	label: string;
};

export const ANALYTICS_RANGES: AnalyticsRangeOption[] = [
	{ days: 7, label: "7D" },
	{ days: 30, label: "30D" },
	{ days: 90, label: "90D" },
];

export const DEFAULT_ANALYTICS_RANGE: AnalyticsRangeDays = 30;

export type AnalyticsMetricCard = {
	key: AnalyticsMetricKey;
	label: string;
	description: string;
};

export const ANALYTICS_METRIC_CARDS: AnalyticsMetricCard[] = [
	{
		key: "conversations",
		label: "Conversations",
		description: "New visitor sessions",
	},
	{
		key: "messages",
		label: "Visitor messages",
		description: "Inbound questions",
	},
	{
		key: "answers",
		label: "AI answers",
		description: "Replies sent by AI",
	},
	{
		key: "escalations",
		label: "Escalations",
		description: "Handed to a human",
	},
	{
		key: "resolutions",
		label: "Resolved",
		description: "Closed in period",
	},
];
