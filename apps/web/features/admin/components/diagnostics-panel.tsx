"use client";

import { api } from "@workspace/backend/api";
import { Badge } from "@workspace/ui";
import { useQuery } from "convex/react";
import { Activity } from "lucide-react";
import { DiagnosticsHealth } from "./diagnostics-health";
import {
	CrawlSection,
	ProvidersSection,
	RateLimitSection,
} from "./diagnostics-sections";
import { formatTime } from "./diagnostics-types";

export const DiagnosticsPanel = ({ enabled }: { enabled: boolean }) => {
	const diagnostics = useQuery(
		api.private.diagnostics.overview,
		enabled ? {} : "skip",
	);

	return (
		<section className="mt-8 rounded-2xl border border-border bg-card p-5">
			<div className="flex items-start justify-between gap-3">
				<div>
					<div className="flex items-center gap-2">
						<Activity className="h-4 w-4" />
						<h2 className="font-semibold tracking-tight">System diagnostics</h2>
					</div>
					<p className="text-xs text-muted-foreground">
						Crawl ingestion, rate limits, and AI or voice provider state. Only
						booleans, counts, models, and timestamps are shown; secret values
						never leave the backend.
					</p>
				</div>
				<Badge variant="secondary">{diagnostics ? "live" : "waiting"}</Badge>
			</div>
			{!enabled ? (
				<p className="mt-4 text-muted-foreground text-sm">
					Admin access required.
				</p>
			) : !diagnostics ? (
				<p className="mt-4 text-muted-foreground text-sm">
					Loading diagnostics…
				</p>
			) : (
				<div className="mt-4 grid gap-3 lg:grid-cols-3">
					<CrawlSection
						crawl={diagnostics.crawl}
						ingestion={diagnostics.ingestion}
					/>
					<RateLimitSection rateLimits={diagnostics.rateLimits} />
					<ProvidersSection providers={diagnostics.providers} />
				</div>
			)}
			{diagnostics ? (
				<p className="mt-3 text-muted-foreground text-xs">
					Snapshot {formatTime(diagnostics.generatedAt)}
				</p>
			) : null}
			<DiagnosticsHealth />
		</section>
	);
};
