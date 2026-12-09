"use client";

import {
	CRAWL_STATUS_LABELS,
	CRAWL_STATUS_ORDER,
	type Diagnostics,
	formatTime,
	formatWindow,
} from "./diagnostics-types";
import {
	chip,
	DetailRow,
	labelText,
	Meter,
	numText,
	rowBetween,
	SectionHeader,
	sectionPad,
	type Tone,
	tile,
	tone,
} from "./diagnostics-ui";

export const CrawlSection = ({
	crawl,
	ingestion,
}: {
	crawl: Diagnostics["crawl"];
	ingestion: Diagnostics["ingestion"];
}) => {
	const hasFailures = crawl.counts.failed > 0;

	return (
		<div className={sectionPad}>
			<SectionHeader
				title="Crawl & ingestion"
				meta={hasFailures ? "attention" : "healthy"}
				tone={hasFailures ? "bad" : "ok"}
			/>
			<dl className="mt-3 grid grid-cols-2 gap-1.5">
				{CRAWL_STATUS_ORDER.map((status) => (
					<div
						key={status}
						className={`flex items-baseline justify-between gap-2 ${tile}`}
					>
						<dt className={labelText}>{CRAWL_STATUS_LABELS[status]}</dt>
						<dd
							className={`text-sm font-semibold tabular-nums ${
								status === "failed" && hasFailures
									? "text-error"
									: "text-foreground"
							}`}
						>
							{crawl.counts[status]}
						</dd>
					</div>
				))}
			</dl>
			<p className={`mt-2 ${labelText}`}>
				<span className={numText}>{crawl.total}</span> recent crawl job
				{crawl.total === 1 ? "" : "s"}
				{crawl.capped ? ", capped at 200 per status" : ""}.
			</p>
			<div className="mt-3">
				<DetailRow
					label="Last started"
					value={formatTime(crawl.latestStartedAt)}
				/>
				<DetailRow
					label="Last finished"
					value={formatTime(crawl.latestCompletedAt)}
				/>
			</div>
			{crawl.latestError ? (
				<p className="mt-2 rounded-md border border-error/25 bg-error/5 px-2.5 py-1.5 text-xs text-error">
					<span className="tabular-nums">
						{formatTime(crawl.latestError.at)}
					</span>{" "}
					· {crawl.latestError.message}
				</p>
			) : null}
			<div className="mt-3 border-t border-hairline pt-3">
				<div className={rowBetween}>
					<span className={labelText}>Knowledge re-embedding</span>
					<span
						className={`inline-flex items-center gap-1.5 text-xs ${
							ingestion.reembedRequired ? tone.warn.text : tone.ok.text
						}`}
					>
						<span
							className={`size-1.5 rounded-full ${
								ingestion.reembedRequired ? tone.warn.dot : tone.ok.dot
							}`}
						/>
						{ingestion.reembedRequired ? "required" : "up to date"}
					</span>
				</div>
				{ingestion.activeReembed ? (
					<p className={`mt-1.5 ${labelText}`}>
						Running since{" "}
						<span className={numText}>
							{formatTime(ingestion.activeReembed.startedAt)}
						</span>{" "}
						·{" "}
						<span className={numText}>{ingestion.activeReembed.processed}</span>{" "}
						processed ·{" "}
						<span className={numText}>{ingestion.activeReembed.failed}</span>{" "}
						failed ·{" "}
						<span className={numText}>{ingestion.activeReembed.attempts}</span>{" "}
						attempts
					</p>
				) : (
					<p className={`mt-1.5 ${labelText}`}>No active re-embedding job.</p>
				)}
				{ingestion.activeReembed?.lastError ? (
					<p className="mt-1.5 text-xs text-error">
						{ingestion.activeReembed.lastError}
					</p>
				) : null}
				<div className="mt-2">
					<DetailRow
						label="Latest knowledge revision"
						value={formatTime(ingestion.latestRevisionAt)}
					/>
				</div>
			</div>
		</div>
	);
};

export const RateLimitSection = ({
	rateLimits,
}: {
	rateLimits: Diagnostics["rateLimits"];
}) => {
	const overall: Tone =
		rateLimits.throttledBuckets > 0
			? "bad"
			: rateLimits.activeBuckets > 0
				? "warn"
				: "muted";

	return (
		<div className={sectionPad}>
			<SectionHeader
				title="Rate limits"
				meta={`${rateLimits.throttledBuckets} throttled`}
				tone={overall}
			/>
			<p className={`mt-1 ${labelText}`}>
				<span className={numText}>{rateLimits.activeBuckets}</span> active org
				bucket{rateLimits.activeBuckets === 1 ? "" : "s"} in the current window.
			</p>
			<ul className="mt-3 space-y-1.5">
				{rateLimits.buckets.map((bucket) => {
					const bucketTone: Tone = bucket.throttled
						? "bad"
						: bucket.active
							? "warn"
							: "muted";

					return (
						<li key={bucket.name} className={`${tile} py-2`}>
							<div className={rowBetween}>
								<span className="truncate font-mono text-[11px] text-ink-muted">
									{bucket.name}
								</span>
								<span
									className={`shrink-0 text-[11px] ${tone[bucketTone].text}`}
								>
									{bucket.throttled
										? "throttled"
										: bucket.active
											? "active"
											: "idle"}
								</span>
							</div>
							<div className="mt-1.5">
								<Meter
									value={bucket.count}
									limit={bucket.limit}
									tone={bucketTone}
								/>
							</div>
							<p className="mt-1 text-[11px] text-ink-subtle">
								per {formatWindow(bucket.windowMs)}
							</p>
						</li>
					);
				})}
			</ul>
		</div>
	);
};

export const ProvidersSection = ({
	providers,
}: {
	providers: Diagnostics["providers"];
}) => {
	const configuredKeys = (["google", "openai", "anthropic"] as const).filter(
		(provider) => providers.ai.keys[provider],
	).length;

	return (
		<div className={sectionPad}>
			<SectionHeader
				title="Providers"
				meta={providers.ai.hasApiKey ? "AI ready" : "AI key missing"}
				tone={providers.ai.hasApiKey ? "ok" : "bad"}
			/>
			<div className="mt-3">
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
			<div className="mt-2 flex flex-wrap items-center gap-1.5">
				<span className="text-[11px] text-ink-subtle">
					<span className={numText}>{configuredKeys}</span>/3 keys
				</span>
				{(["google", "openai", "anthropic"] as const).map((provider) => (
					<span
						key={provider}
						className={`${chip} ${
							providers.ai.keys[provider]
								? "border-hairline bg-surface-2 text-ink-muted"
								: "border-error/30 bg-error/5 text-error"
						}`}
					>
						{provider}
					</span>
				))}
			</div>
			<div className="mt-3 border-t border-hairline pt-3">
				<div className={rowBetween}>
					<span className={labelText}>Voice</span>
					<span
						className={`inline-flex items-center gap-1.5 text-xs ${
							providers.voice.configured ? tone.ok.text : tone.muted.text
						}`}
					>
						<span
							className={`size-1.5 rounded-full ${
								providers.voice.configured ? tone.ok.dot : tone.muted.dot
							}`}
						/>
						{providers.voice.configured ? "configured" : "not configured"}
					</span>
				</div>
				<div className="mt-2">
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
		</div>
	);
};
