"use client";

import { api } from "@workspace/backend/api";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { useState } from "react";
import { DEFAULT_ANALYTICS_RANGE } from "../../constants";
import { downloadAnalyticsCsv } from "../../lib/analytics-csv";
import {
	formatRangeLabel,
	formatResolutionRate,
	hasAnalyticsActivity,
} from "../../lib/format";
import type { AnalyticsRangeDays } from "../../types";
import { AnalyticsBreakdown } from "../analytics-breakdown";
import { AnalyticsCsat } from "../analytics-csat";
import { AnalyticsHeader } from "../analytics-header";
import { AnalyticsStats } from "../analytics-stats";
import { AnalyticsTrend } from "../analytics-trend";
import { AnalyticsUnitEconomics } from "../analytics-unit-economics";

const AnalyticsSkeleton = () => (
	<div className="space-y-4 lg:space-y-6">
		<div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
			{[1, 2, 3, 4, 5, 6].map((item) => (
				<div
					key={item}
					className="h-36 animate-pulse rounded-lg bg-surface-2"
				/>
			))}
		</div>
		<div className="h-80 animate-pulse rounded-lg bg-surface-2" />
		<div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
			<div className="h-64 animate-pulse rounded-lg bg-surface-2" />
			<div className="h-64 animate-pulse rounded-lg bg-surface-2" />
			<div className="h-64 animate-pulse rounded-lg bg-surface-2" />
		</div>
	</div>
);

export const AnalyticsView = () => {
	const [days, setDays] = useState<AnalyticsRangeDays>(DEFAULT_ANALYTICS_RANGE);
	const overview = useQuery(api.private.analytics.getOverview, { days });
	const csat = useQuery(api.private.csat.getOverview, { days });
	const answerMetrics = useQuery(api.private.answerMetrics.getAnswerMetrics, {
		days,
	});

	const handleExport = () => {
		if (overview) downloadAnalyticsCsv(overview, csat ?? null);
	};

	return (
		<div className="min-h-svh w-full bg-canvas text-foreground selection:bg-primary/15 selection:text-foreground">
			<div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
				<AnalyticsHeader
					days={days}
					onDaysChange={setDays}
					onExport={handleExport}
					canExport={Boolean(overview)}
				/>

				{overview === undefined ? (
					<AnalyticsSkeleton />
				) : (
					<div className="space-y-4 lg:space-y-6">
						<div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-subtle">
							<span className="tabular-nums">
								{formatRangeLabel(overview.range.start, overview.range.end)}
							</span>
							<span>
								Resolution rate{" "}
								<span className="font-medium tabular-nums text-foreground">
									{formatResolutionRate(overview.totals)}
								</span>
							</span>
						</div>

						<AnalyticsStats
							totals={overview.totals}
							previousTotals={overview.previousTotals}
						/>

						{hasAnalyticsActivity(overview.totals) ? null : (
							<div className="rounded-lg border border-dashed border-hairline-strong bg-surface-1 px-5 py-4 text-sm text-ink-subtle">
								No activity recorded in this range yet. New conversations,
								answers, intents, and cited documents appear here as they
								happen.
							</div>
						)}

						<AnalyticsTrend series={overview.series} />

						{answerMetrics ? (
							<AnalyticsUnitEconomics
								totals={answerMetrics.totals}
								answers={answerMetrics.answers}
							/>
						) : null}

						<div
							className={`grid gap-4 lg:gap-6 ${csat ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}
						>
							<AnalyticsBreakdown
								title="Top intents"
								description="What visitors are asking about."
								items={overview.topIntents}
								emptyLabel="No intents recorded in this range."
							/>
							<AnalyticsBreakdown
								title="Top documents"
								description="Sources cited most often in answers."
								items={overview.topDocuments}
								emptyLabel="No cited documents in this range."
							/>
							<AnalyticsCsat csat={csat ?? null} />
						</div>
					</div>
				)}
			</div>
		</div>
	);
};
