"use client";

import {
	ArrowDownRight,
	ArrowUpRight,
	CheckCircle2,
	MessageSquare,
	MessagesSquare,
	Sparkles,
	UserRoundCheck,
} from "lucide-react";
import type { ReactNode } from "react";

import { ANALYTICS_METRIC_CARDS, type AnalyticsMetricCard } from "../constants";
import { formatCount, formatDelta, formatResolutionRate } from "../lib/format";
import type { AnalyticsMetricKey, AnalyticsTotals } from "../types";

const METRIC_ICONS: Record<AnalyticsMetricKey, ReactNode> = {
	conversations: <MessageSquare className="h-4 w-4" />,
	messages: <MessagesSquare className="h-4 w-4" />,
	answers: <Sparkles className="h-4 w-4" />,
	escalations: <UserRoundCheck className="h-4 w-4" />,
	resolutions: <CheckCircle2 className="h-4 w-4" />,
};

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
	const Icon = positive ? ArrowUpRight : ArrowDownRight;

	if (isZero) {
		return <span className="text-xs text-muted-foreground">No change</span>;
	}

	return (
		<span className="flex items-center gap-1 text-xs text-muted-foreground">
			{isNew ? null : (
				<Icon
					className={`h-3 w-3 ${positive ? "text-emerald-500" : "text-rose-500"}`}
				/>
			)}
			<span className="font-semibold text-foreground/80">{delta}</span>
			<span>vs previous</span>
		</span>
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
	<div className="rounded-2xl border border-border/40 bg-card/50 p-5 transition-colors hover:bg-card">
		<div className="flex items-center justify-between text-muted-foreground">
			<span className="text-[11px] font-semibold uppercase tracking-wider">
				{metric.label}
			</span>
			{METRIC_ICONS[metric.key]}
		</div>
		<p className="mt-3 text-3xl font-semibold tracking-tight">
			{formatCount(totals[metric.key])}
		</p>
		<div className="mt-2 flex flex-col gap-1">
			<span className="text-xs text-muted-foreground">
				{metric.description}
			</span>
			<Delta
				current={totals[metric.key]}
				previous={previousTotals[metric.key]}
			/>
		</div>
	</div>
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
		<div className="rounded-2xl border border-border/40 bg-card/50 p-5 transition-colors hover:bg-card">
			<div className="flex items-center justify-between text-muted-foreground">
				<span className="text-[11px] font-semibold uppercase tracking-wider">
					Resolution rate
				</span>
				<CheckCircle2 className="h-4 w-4" />
			</div>
			<p className="mt-3 text-3xl font-semibold tracking-tight">
				{formatResolutionRate(totals)}
			</p>
			<div className="mt-2 flex flex-col gap-1">
				<span className="text-xs text-muted-foreground">
					Resolved vs escalated
				</span>
				<span className="text-xs text-muted-foreground">
					{formatCount(totals.resolutions)} resolved ·{" "}
					{formatCount(totals.escalations)} escalated
				</span>
			</div>
		</div>
	</section>
);
