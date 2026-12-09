import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { providerFromPluginService } from "../lib/aiProviders";
import {
	CRAWL_SCAN_LIMIT,
	CRAWL_STATUSES,
	type CrawlStatus,
	diagnosticsOverviewValidator,
	organizationRateLimitBuckets,
	sanitizeDiagnosticMessage,
} from "../lib/diagnostics";
import { authedQuery } from "../lib/functions";
import { requireAdmin } from "../lib/rbac";
import { uniqueDoc } from "../lib/uniqueDoc";
import { resolveAiSettings } from "../system/ai/settings";

type CrawlDiagnostics = {
	counts: Record<CrawlStatus, number>;
	total: number;
	capped: boolean;
	latestStartedAt: number | null;
	latestCompletedAt: number | null;
	latestError: { message: string; at: number } | null;
};

type ActiveReembed = {
	processed: number;
	failed: number;
	attempts: number;
	lastError: string | null;
	startedAt: number;
	nextRunAt: number;
};

type IngestionDiagnostics = {
	reembedRequired: boolean;
	activeReembed: ActiveReembed | null;
	latestRevisionAt: number | null;
};

const emptyCrawlCounts = (): Record<CrawlStatus, number> => ({
	pending: 0,
	crawling: 0,
	completed: 0,
	failed: 0,
	cancelled: 0,
});

const loadCrawlDiagnostics = async (
	ctx: QueryCtx,
	organizationId: string,
): Promise<CrawlDiagnostics> => {
	const counts = emptyCrawlCounts();
	let total = 0;
	let capped = false;
	let latestStartedAt: number | null = null;
	let latestCompletedAt: number | null = null;
	let latestError: { message: string; at: number } | null = null;

	for (const status of CRAWL_STATUSES) {
		const jobs = await ctx.db
			.query("crawlJobs")
			.withIndex("by_organization_and_status", (q) =>
				q.eq("organizationId", organizationId).eq("status", status),
			)
			.order("desc")
			.take(CRAWL_SCAN_LIMIT + 1);

		if (jobs.length > CRAWL_SCAN_LIMIT) {
			capped = true;
		}

		const recent = jobs.slice(0, CRAWL_SCAN_LIMIT);
		counts[status] = recent.length;
		total += recent.length;

		for (const job of recent) {
			latestStartedAt =
				latestStartedAt === null
					? job.startedAt
					: Math.max(latestStartedAt, job.startedAt);

			if (job.completedAt !== undefined) {
				latestCompletedAt =
					latestCompletedAt === null
						? job.completedAt
						: Math.max(latestCompletedAt, job.completedAt);
			}

			if (status === "failed" && job.error && job.error.trim().length > 0) {
				const at = job.completedAt ?? job.startedAt;
				if (latestError === null || at > latestError.at) {
					latestError = {
						message: sanitizeDiagnosticMessage(job.error),
						at,
					};
				}
			}
		}
	}

	return {
		counts,
		total,
		capped,
		latestStartedAt,
		latestCompletedAt,
		latestError,
	};
};

const loadIngestionDiagnostics = async (
	ctx: QueryCtx,
	organizationId: string,
	reembedRequired: boolean,
): Promise<IngestionDiagnostics> => {
	const [job, latestRevision] = await Promise.all([
		ctx.db
			.query("reembedJobs")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", organizationId),
			)
			.first(),
		ctx.db
			.query("documentRevisions")
			.withIndex("by_organization_id_and_revised_at", (q) =>
				q.eq("organizationId", organizationId),
			)
			.order("desc")
			.first(),
	]);

	return {
		reembedRequired,
		activeReembed: job
			? {
					processed: job.processed,
					failed: job.failed,
					attempts: job.attempts,
					lastError: job.error ? sanitizeDiagnosticMessage(job.error) : null,
					startedAt: job._creationTime,
					nextRunAt: job.nextRunAt,
				}
			: null,
		latestRevisionAt: latestRevision?.revisedAt ?? null,
	};
};

const loadRateLimitDiagnostics = async (
	ctx: QueryCtx,
	organizationId: string,
	now: number,
) => {
	const buckets = await Promise.all(
		organizationRateLimitBuckets(organizationId).map(async (bucket) => {
			const record = await ctx.db
				.query("rateLimits")
				.withIndex("by_key", (q) => q.eq("key", bucket.key))
				.first();
			const active =
				record !== null && now - record.windowStart < bucket.rule.windowMs;
			const count = record?.count ?? 0;

			return {
				name: bucket.name,
				count,
				limit: bucket.rule.limit,
				windowMs: bucket.rule.windowMs,
				windowStart: record?.windowStart ?? null,
				active,
				throttled: active && count >= bucket.rule.limit,
			};
		}),
	);

	return {
		activeBuckets: buckets.filter((bucket) => bucket.active).length,
		throttledBuckets: buckets.filter((bucket) => bucket.throttled).length,
		buckets,
	};
};

const loadProviderDiagnostics = async (
	ctx: QueryCtx,
	organizationId: string,
	settings: Doc<"aiSettings"> | null,
) => {
	const [plugins, widgetSettings, webhooks] = await Promise.all([
		ctx.db
			.query("plugins")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", organizationId),
			)
			.collect(),
		uniqueDoc(
			ctx.db
				.query("widgetSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", organizationId),
				),
		),
		ctx.db
			.query("webhookEndpoints")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", organizationId),
			)
			.collect(),
	]);

	const keys = { google: false, openai: false, anthropic: false };
	let vapiConfigured = false;
	let vapiUpdatedAt: number | null = null;

	for (const plugin of plugins) {
		const provider = providerFromPluginService(plugin.service);
		if (provider) {
			keys[provider] = true;
		}
		if (plugin.service === "vapi") {
			vapiConfigured = true;
			vapiUpdatedAt = plugin.updatedAt ?? null;
		}
	}

	const resolved = resolveAiSettings(settings);
	const assistantId = widgetSettings?.vapiSettings.assistantId?.trim() ?? "";
	const phoneNumber = widgetSettings?.vapiSettings.phoneNumber?.trim() ?? "";
	const lastWebhookUpdate = webhooks.reduce<number | null>(
		(latest, endpoint) =>
			latest === null
				? endpoint.updatedAt
				: Math.max(latest, endpoint.updatedAt),
		null,
	);

	return {
		ai: {
			provider: resolved.provider,
			model: resolved.model,
			embeddingProvider: resolved.embedding.provider,
			embeddingModel: resolved.embedding.model,
			embeddingDimension: resolved.embedding.dimension,
			keys,
			hasApiKey: keys[resolved.provider],
			embeddingHasApiKey: keys[resolved.embedding.provider],
			customBaseUrl: Boolean(resolved.baseUrl),
			strictGrounded: resolved.strictGrounded,
			retrievalThreshold: resolved.retrievalThreshold,
			reembedRequired: resolved.reembedRequired,
			lastUpdatedAt: settings?.updatedAt ?? null,
		},
		voice: {
			configured: vapiConfigured,
			updatedAt: vapiUpdatedAt,
			assistantConfigured: assistantId.length > 0,
			phoneNumberConfigured: phoneNumber.length > 0,
			webhooks: {
				total: webhooks.length,
				active: webhooks.filter((endpoint) => endpoint.active).length,
				lastUpdatedAt: lastWebhookUpdate,
			},
		},
	};
};

export const overview = authedQuery({
	args: {},
	returns: diagnosticsOverviewValidator,
	handler: async (ctx) => {
		requireAdmin(ctx);
		const now = Date.now();
		const settings = await uniqueDoc(
			ctx.db
				.query("aiSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", ctx.orgId),
				),
		);
		const [crawl, ingestion, rateLimits, providers] = await Promise.all([
			loadCrawlDiagnostics(ctx, ctx.orgId),
			loadIngestionDiagnostics(
				ctx,
				ctx.orgId,
				settings?.reembedRequired ?? false,
			),
			loadRateLimitDiagnostics(ctx, ctx.orgId, now),
			loadProviderDiagnostics(ctx, ctx.orgId, settings),
		]);

		return {
			generatedAt: now,
			crawl,
			ingestion,
			rateLimits,
			providers,
		};
	},
});
