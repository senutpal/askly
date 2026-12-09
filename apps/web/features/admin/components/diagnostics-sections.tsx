"use client";

import { Badge } from "@workspace/ui";
import {
	CRAWL_STATUS_LABELS,
	CRAWL_STATUS_ORDER,
	type Diagnostics,
	formatTime,
	formatWindow,
	toneVariant,
} from "./diagnostics-types";

const DetailRow = ({ label, value }: { label: string; value: string }) => (
	<div className="flex items-start justify-between gap-3">
		<span className="text-muted-foreground">{label}</span>
		<span className="text-right">{value}</span>
	</div>
);

export const CrawlSection = ({
	crawl,
	ingestion,
}: {
	crawl: Diagnostics["crawl"];
	ingestion: Diagnostics["ingestion"];
}) => {
	const hasFailures = crawl.counts.failed > 0;

	return (
		<div className="rounded-xl border border-border/60 p-4">
			<div className="flex items-center justify-between gap-2">
				<h3 className="font-medium text-sm">Crawl &amp; ingestion</h3>
				<Badge variant={toneVariant(hasFailures ? "bad" : "ok")}>
					{hasFailures ? "failures" : "healthy"}
				</Badge>
			</div>
			<div className="mt-3 grid grid-cols-2 gap-2">
				{CRAWL_STATUS_ORDER.map((status) => (
					<div
						key={status}
						className="rounded-md bg-muted/40 px-2 py-1.5 text-xs"
					>
						<span className="text-muted-foreground">
							{CRAWL_STATUS_LABELS[status]}
						</span>
						<span className="ml-2 font-semibold">{crawl.counts[status]}</span>
					</div>
				))}
			</div>
			<p className="mt-2 text-muted-foreground text-xs">
				{crawl.total} recent crawl job{crawl.total === 1 ? "" : "s"}.
			</p>
			{crawl.capped ? (
				<p className="mt-2 text-muted-foreground text-xs">
					Counts cover the most recent 200 jobs per status.
				</p>
			) : null}
			<div className="mt-3 space-y-1 text-xs">
				<DetailRow
					label="Last crawl started"
					value={formatTime(crawl.latestStartedAt)}
				/>
				<DetailRow
					label="Last crawl finished"
					value={formatTime(crawl.latestCompletedAt)}
				/>
			</div>
			{crawl.latestError ? (
				<p className="mt-2 rounded-md border border-destructive/30 bg-destructive/5 px-2 py-1.5 text-xs">
					Last failure: {crawl.latestError.message} (
					{formatTime(crawl.latestError.at)})
				</p>
			) : null}
			<div className="mt-3 space-y-1 border-t border-border/60 pt-3 text-xs">
				<div className="flex items-center justify-between gap-2">
					<span className="text-muted-foreground">Knowledge re-embedding</span>
					<Badge
						variant={toneVariant(ingestion.reembedRequired ? "warn" : "muted")}
					>
						{ingestion.reembedRequired ? "required" : "up to date"}
					</Badge>
				</div>
				{ingestion.activeReembed ? (
					<p className="text-muted-foreground">
						Running since {formatTime(ingestion.activeReembed.startedAt)} ·{" "}
						{ingestion.activeReembed.processed} processed ·{" "}
						{ingestion.activeReembed.failed} failed ·{" "}
						{ingestion.activeReembed.attempts} attempts
					</p>
				) : (
					<p className="text-muted-foreground">No active re-embedding job.</p>
				)}
				{ingestion.activeReembed?.lastError ? (
					<p className="text-destructive">
						Last error: {ingestion.activeReembed.lastError}
					</p>
				) : null}
				<DetailRow
					label="Latest knowledge revision"
					value={formatTime(ingestion.latestRevisionAt)}
				/>
			</div>
		</div>
	);
};

export const RateLimitSection = ({
	rateLimits,
}: {
	rateLimits: Diagnostics["rateLimits"];
}) => (
	<div className="rounded-xl border border-border/60 p-4">
		<div className="flex items-center justify-between gap-2">
			<h3 className="font-medium text-sm">Rate limits</h3>
			<Badge
				variant={toneVariant(
					rateLimits.throttledBuckets > 0
						? "bad"
						: rateLimits.activeBuckets > 0
							? "warn"
							: "muted",
				)}
			>
				{rateLimits.throttledBuckets} throttled
			</Badge>
		</div>
		<p className="mt-1 text-muted-foreground text-xs">
			{rateLimits.activeBuckets} active org bucket
			{rateLimits.activeBuckets === 1 ? "" : "s"} in the current window.
		</p>
		<ul className="mt-3 space-y-2">
			{rateLimits.buckets.map((bucket) => (
				<li key={bucket.name} className="rounded-md bg-muted/40 px-2 py-1.5">
					<div className="flex items-center justify-between gap-2 text-xs">
						<span className="font-medium">{bucket.name}</span>
						<Badge
							variant={toneVariant(
								bucket.throttled ? "bad" : bucket.active ? "warn" : "muted",
							)}
						>
							{bucket.throttled
								? "throttled"
								: bucket.active
									? "active"
									: "idle"}
						</Badge>
					</div>
					<p className="mt-1 text-muted-foreground text-xs">
						{Math.round(bucket.count)} / {bucket.limit} per{" "}
						{formatWindow(bucket.windowMs)}
					</p>
				</li>
			))}
		</ul>
	</div>
);

export const ProvidersSection = ({
	providers,
}: {
	providers: Diagnostics["providers"];
}) => (
	<div className="rounded-xl border border-border/60 p-4">
		<div className="flex items-center justify-between gap-2">
			<h3 className="font-medium text-sm">Providers</h3>
			<Badge variant={toneVariant(providers.ai.hasApiKey ? "ok" : "bad")}>
				{providers.ai.hasApiKey ? "AI ready" : "AI key missing"}
			</Badge>
		</div>
		<div className="mt-3 space-y-1 text-xs">
			<DetailRow
				label="Chat model"
				value={`${providers.ai.provider} · ${providers.ai.model}`}
			/>
			<DetailRow
				label="Embeddings"
				value={`${providers.ai.embeddingProvider} · ${providers.ai.embeddingModel} · ${providers.ai.embeddingDimension}d`}
			/>
			<DetailRow
				label="Embedding key"
				value={providers.ai.embeddingHasApiKey ? "set" : "missing"}
			/>
			<DetailRow
				label="Strict grounded"
				value={providers.ai.strictGrounded ? "on" : "off"}
			/>
			<DetailRow
				label="Retrieval threshold"
				value={providers.ai.retrievalThreshold.toFixed(2)}
			/>
			<DetailRow
				label="Custom base URL"
				value={providers.ai.customBaseUrl ? "configured" : "default"}
			/>
		</div>
		<div className="mt-2 flex flex-wrap gap-1">
			{(["google", "openai", "anthropic"] as const).map((provider) => (
				<Badge
					key={provider}
					variant={providers.ai.keys[provider] ? "secondary" : "outline"}
				>
					{provider} key {providers.ai.keys[provider] ? "set" : "missing"}
				</Badge>
			))}
		</div>
		<div className="mt-3 space-y-1 border-t border-border/60 pt-3 text-xs">
			<div className="flex items-center justify-between gap-2">
				<span className="text-muted-foreground">Voice (Vapi)</span>
				<Badge
					variant={toneVariant(providers.voice.configured ? "ok" : "muted")}
				>
					{providers.voice.configured ? "configured" : "not configured"}
				</Badge>
			</div>
			<DetailRow
				label="Assistant"
				value={providers.voice.assistantConfigured ? "set" : "not set"}
			/>
			<DetailRow
				label="Phone number"
				value={providers.voice.phoneNumberConfigured ? "set" : "not set"}
			/>
			<DetailRow
				label="Webhooks"
				value={`${providers.voice.webhooks.active} active / ${providers.voice.webhooks.total} total`}
			/>
		</div>
	</div>
);
