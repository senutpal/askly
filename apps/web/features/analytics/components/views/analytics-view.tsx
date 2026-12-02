"use client";

import { api } from "@workspace/backend/api";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { FileText, Target } from "lucide-react";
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
	<div className="space-y-6">
		<div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
			{[1, 2, 3, 4, 5, 6].map((item) => (
				<div
					key={item}
					className="h-36 animate-pulse rounded-2xl bg-muted/50"
				/>
			))}
		</div>
		<div className="h-80 animate-pulse rounded-3xl bg-muted/50" />
		<div className="grid gap-6 md:grid-cols-2">
			<div className="h-72 animate-pulse rounded-3xl bg-muted/50" />
			<div className="h-72 animate-pulse rounded-3xl bg-muted/50" />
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
		<div className="min-h-screen w-full bg-background text-foreground selection:bg-primary/10 selection:text-primary dark:bg-neutral-900">
			<div className="mx-auto max-w-[1400px] p-6 sm:p-8 lg:p-12">
				<AnalyticsHeader
					days={days}
					onDaysChange={setDays}
					onExport={handleExport}
					canExport={Boolean(overview)}
				/>

				{overview === undefined ? (
					<AnalyticsSkeleton />
				) : (
					<div className="space-y-6">
						<div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
							<span>
								{formatRangeLabel(overview.range.start, overview.range.end)}
							</span>
							<span>
								Resolution rate{" "}
								<span className="font-semibold text-foreground">
									{formatResolutionRate(overview.totals)}
								</span>
							</span>
						</div>

						<AnalyticsStats
							totals={overview.totals}
							previousTotals={overview.previousTotals}
						/>

						<AnalyticsCsat csat={csat ?? null} />

						{hasAnalyticsActivity(overview.totals) ? null : (
							<div className="rounded-2xl border border-dashed border-border/60 bg-muted/20 px-5 py-4 text-sm text-muted-foreground">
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

						<div className="grid gap-6 md:grid-cols-2">
							<AnalyticsBreakdown
								title="Top intents"
								description="What visitors are asking about."
								items={overview.topIntents}
								emptyLabel="No intents recorded in this range."
								icon={<Target className="h-4 w-4" />}
							/>
							<AnalyticsBreakdown
								title="Top documents"
								description="Sources cited most often in answers."
								items={overview.topDocuments}
								emptyLabel="No cited documents in this range."
								icon={<FileText className="h-4 w-4" />}
							/>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};
