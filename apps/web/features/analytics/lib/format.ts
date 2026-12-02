import type { AnalyticsTotals } from "../types";

const countFormatter = new Intl.NumberFormat("en-US");

const shortDayFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});

const longDayFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric",
	timeZone: "UTC",
});

export const formatCount = (value: number) => countFormatter.format(value);

export const formatShortDay = (timestamp: number) =>
	shortDayFormatter.format(new Date(timestamp));

export const formatLongDay = (timestamp: number) =>
	longDayFormatter.format(new Date(timestamp));

export const formatRangeLabel = (start: number, end: number) =>
	`${longDayFormatter.format(new Date(start))} – ${longDayFormatter.format(new Date(end))}`;

export const formatDelta = (current: number, previous: number) => {
	if (previous === 0) return current > 0 ? "New" : "0%";
	const change = Math.round(((current - previous) / previous) * 100);
	return `${change > 0 ? "+" : ""}${change}%`;
};

export const hasAnalyticsActivity = (totals: AnalyticsTotals) =>
	Object.values(totals).some((value) => value > 0);

export const formatResolutionRate = (totals: AnalyticsTotals) => {
	const attempts = totals.resolutions + totals.escalations;
	if (attempts === 0) return "—";
	return `${Math.round((totals.resolutions / attempts) * 100)}%`;
};

const usdFormatter = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	minimumFractionDigits: 4,
	maximumFractionDigits: 4,
});

const usdWholeFormatter = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

export const formatUsd = (value: number) =>
	value >= 1 ? usdWholeFormatter.format(value) : usdFormatter.format(value);

export const formatUsdPrecise = (value: number) => usdFormatter.format(value);

export const formatLatencyMs = (ms: number) => {
	if (ms <= 0) return "—";
	if (ms < 1000) return `${Math.round(ms)} ms`;
	return `${(ms / 1000).toFixed(2)} s`;
};
