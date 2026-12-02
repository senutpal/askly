import type { api } from "@workspace/backend/api";
import type { FunctionReturnType } from "convex/server";

export type AnalyticsOverview = FunctionReturnType<
	typeof api.private.analytics.getOverview
>;

export type AnalyticsSeriesPoint = AnalyticsOverview["series"][number];

export type AnalyticsCounter = AnalyticsOverview["topIntents"][number];

export type CsatOverview = FunctionReturnType<
	typeof api.private.csat.getOverview
>;

export type AnalyticsTotals = AnalyticsOverview["totals"];

export type AnalyticsRangeDays = 7 | 30 | 90;

export type AnalyticsMetricKey = keyof AnalyticsTotals;

export type AnswerMetricsOverview = FunctionReturnType<
	typeof api.private.answerMetrics.getAnswerMetrics
>;

export type AnswerMetric = AnswerMetricsOverview["answers"][number];

export type AnswerMetricTotals = AnswerMetricsOverview["totals"];
