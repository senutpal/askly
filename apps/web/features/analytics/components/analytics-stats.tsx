"use client";

import type { ReactNode } from "react";

import { ANALYTICS_METRIC_CARDS, type AnalyticsMetricCard } from "../constants";
import { formatCount, formatDelta, formatResolutionRate } from "../lib/format";
import type { AnalyticsTotals } from "../types";

const StatCard = ({
	label,
	value,
	context,
	footer,
}: {
	label: string;
	value: string;
	context: string;
	footer?: ReactNode;
}) => (
	<div className="rounded-lg border border-hairline bg-surface-1 p-5">
		<p className="text-xs font-medium text-ink-subtle">{label}</p>
		<p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
			{value}
		</p>
		<p className="mt-1 text-xs text-ink-subtle">{context}</p>
		{footer}
	</div>
);

const Delta = ({
	current,
	previous,
}: {
	current: number;
	previous: number;
}) => {
	const delta = formatDelta(current, previous);
	const isNew = delta === "New";
	const isZero = delta === "0%";
	const positive = current > previous;
	const tone =
		isZero || isNew
			? "text-foreground"
			: positive
				? "text-success"
				: "text-error";

	return (
		<p className="mt-2 text-xs tabular-nums text-ink-subtle">
			<span className={`font-medium ${tone}`}>
				{isZero ? "No change" : delta}
			</span>{" "}
			{isNew ? "in this period" : "vs previous period"}
		</p>
	);
};

const MetricCard = ({
	metric,
	totals,
	previousTotals,
}: {
	metric: AnalyticsMetricCard;
	totals: AnalyticsTotals;
	previousTotals: AnalyticsTotals;
}) => (
	<StatCard
		label={metric.label}
		value={formatCount(totals[metric.key])}
		context={metric.description}
		footer={
			<Delta
				current={totals[metric.key]}
				previous={previousTotals[metric.key]}
			/>
		}
	/>
);

export const AnalyticsStats = ({
	totals,
	previousTotals,
}: {
	totals: AnalyticsTotals;
	previousTotals: AnalyticsTotals;
}) => (
	<section className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
		{ANALYTICS_METRIC_CARDS.map((metric) => (
			<MetricCard
				key={metric.key}
				metric={metric}
				totals={totals}
				previousTotals={previousTotals}
			/>
		))}
		<StatCard
			label="Resolution rate"
			value={formatResolutionRate(totals)}
			context="Resolved vs escalated"
			footer={
				<p className="mt-2 text-xs tabular-nums text-ink-subtle">
					<span className="font-medium text-foreground">
						{formatCount(totals.resolutions)}
					</span>{" "}
					resolved ·{" "}
					<span className="font-medium text-foreground">
						{formatCount(totals.escalations)}
					</span>{" "}
					escalated
				</p>
			}
		/>
	</section>
);
