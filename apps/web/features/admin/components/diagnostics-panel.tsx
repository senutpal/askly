"use client";

import { api } from "@workspace/backend/api";
import { useQuery } from "convex/react";
import { Activity } from "lucide-react";
import { DiagnosticsHealth } from "./diagnostics-health";
import {
	CrawlSection,
	ProvidersSection,
	RateLimitSection,
} from "./diagnostics-sections";
import { formatTime } from "./diagnostics-types";

type SummaryTone = "default" | "success" | "warning" | "error";

const summaryTone: Record<SummaryTone, string> = {
	default: "text-foreground",
	success: "text-success",
	warning: "text-warning",
	error: "text-error",
};

const SummaryCell = ({
	label,
	value,
	tone = "default",
}: {
	label: string;
	value: string | number;
	tone?: SummaryTone;
}) => (
	<div className="px-4 py-3">
		<dt className="text-xs text-ink-subtle">{label}</dt>
		<dd
			className={`mt-1 text-base font-semibold tabular-nums ${summaryTone[tone]}`}
		>
			{value}
		</dd>
	</div>
);

export const DiagnosticsPanel = ({ enabled }: { enabled: boolean }) => {
	const diagnostics = useQuery(
		api.private.diagnostics.overview,
		enabled ? {} : "skip",
	);

	const configuredKeys = diagnostics
		? Object.values(diagnostics.providers.ai.keys).filter(Boolean).length
		: 0;
	const hasFailures = (diagnostics?.crawl.counts.failed ?? 0) > 0;
	const hasThrottling = (diagnostics?.rateLimits.throttledBuckets ?? 0) > 0;

	return (
		<section className="mt-8 overflow-hidden rounded-lg border border-hairline bg-surface-1 text-foreground">
			<header className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
				<div className="flex items-start gap-3">
					<div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted">
						<Activity className="size-4" strokeWidth={1.5} />
					</div>
					<div className="min-w-0">
						<h2 className="text-base font-medium text-foreground">
							System diagnostics
						</h2>
						<p className="mt-0.5 max-w-xl text-xs text-ink-subtle">
							Crawl ingestion, rate limits, and provider state. Only booleans,
							counts, models, and timestamps are shown; secret values never
							leave the backend.
						</p>
					</div>
				</div>
				<span
					className={`inline-flex items-center gap-1.5 text-xs ${
						diagnostics ? "text-success" : "text-ink-subtle"
					}`}
				>
					<span
						className={`size-1.5 rounded-full ${
							diagnostics ? "bg-success" : "bg-ink-tertiary"
						}`}
					/>
					{!enabled ? "locked" : diagnostics ? "live" : "loading"}
				</span>
			</header>

			{!enabled ? (
				<p className="border-t border-hairline px-4 py-4 text-sm text-ink-subtle sm:px-5">
					Admin access required.
				</p>
			) : !diagnostics ? (
				<div className="border-t border-hairline px-4 py-4 sm:px-5">
					<div className="h-20 animate-pulse rounded-md bg-surface-2" />
				</div>
			) : (
				<>
					<dl className="grid grid-cols-2 divide-y divide-hairline border-y border-hairline sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
						<SummaryCell label="Crawl jobs" value={diagnostics.crawl.total} />
						<SummaryCell
							label="Failed crawls"
							value={diagnostics.crawl.counts.failed}
							tone={hasFailures ? "error" : "default"}
						/>
						<SummaryCell
							label="Throttled buckets"
							value={diagnostics.rateLimits.throttledBuckets}
							tone={hasThrottling ? "warning" : "default"}
						/>
						<SummaryCell
							label="Active buckets"
							value={diagnostics.rateLimits.activeBuckets}
						/>
						<SummaryCell
							label="Provider keys"
							value={`${configuredKeys}/3`}
							tone={configuredKeys === 3 ? "success" : "warning"}
						/>
					</dl>

					<div className="grid divide-y divide-hairline lg:grid-cols-12 lg:divide-x lg:divide-y-0">
						<div className="lg:col-span-5">
							<CrawlSection
								crawl={diagnostics.crawl}
								ingestion={diagnostics.ingestion}
							/>
						</div>
						<div className="lg:col-span-3">
							<RateLimitSection rateLimits={diagnostics.rateLimits} />
						</div>
						<div className="lg:col-span-4">
							<ProvidersSection providers={diagnostics.providers} />
						</div>
					</div>
				</>
			)}

			<DiagnosticsHealth />

			{diagnostics ? (
				<footer className="border-t border-hairline px-4 py-2.5 text-xs tabular-nums text-ink-subtle sm:px-5">
					Snapshot {formatTime(diagnostics.generatedAt)}
				</footer>
			) : null}
		</section>
	);
};
