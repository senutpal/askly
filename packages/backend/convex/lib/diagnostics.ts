import { v } from "convex/values";
import { aiProviderValidator, embeddingProviderValidator } from "./aiProviders";
import { RATE_LIMITS, type RateLimitRule } from "./rateLimit";

const MAX_MESSAGE_LENGTH = 180;
const URL_PATTERN = /https?:\/\/\S+/gi;
const LONG_TOKEN_PATTERN = /\b[A-Za-z0-9_-]{32,}\b/g;

export const CRAWL_STATUSES = [
	"pending",
	"crawling",
	"completed",
	"failed",
	"cancelled",
] as const;

export type CrawlStatus = (typeof CRAWL_STATUSES)[number];

export const CRAWL_SCAN_LIMIT = 200;

export const sanitizeDiagnosticMessage = (value: string): string => {
	const sanitized = value
		.replace(URL_PATTERN, "[url]")
		.replace(LONG_TOKEN_PATTERN, "[redacted]")
		.replace(/\s+/g, " ")
		.trim();

	return sanitized.length > MAX_MESSAGE_LENGTH
		? `${sanitized.slice(0, MAX_MESSAGE_LENGTH - 1)}…`
		: sanitized;
};

export type OrganizationRateLimitBucket = {
	name: string;
	key: string;
	rule: RateLimitRule;
};

export const organizationRateLimitBuckets = (
	organizationId: string,
): OrganizationRateLimitBucket[] => [
	{
		name: "Messages",
		key: `message:org:${organizationId}`,
		rule: RATE_LIMITS.messagePerOrganization,
	},
	{
		name: "Rolling messages",
		key: `rolling:message:org:${organizationId}`,
		rule: RATE_LIMITS.rollingMessagePerOrganization,
	},
	{
		name: "Contact sessions",
		key: `contact-session:org:${organizationId}`,
		rule: RATE_LIMITS.contactSessionPerOrganization,
	},
	{
		name: "Crawls started",
		key: `crawl:start:org:${organizationId}`,
		rule: RATE_LIMITS.crawlStartPerOrganization,
	},
	{
		name: "Crawl imports",
		key: `crawl:import:org:${organizationId}`,
		rule: RATE_LIMITS.crawlImportPerOrganization,
	},
	{
		name: "Uploads",
		key: `upload:org:${organizationId}`,
		rule: RATE_LIMITS.uploadPerOrganization,
	},
	{
		name: "Widget challenges",
		key: `challenge:org:${organizationId}`,
		rule: RATE_LIMITS.challengePerOrganization,
	},
	{
		name: "Organization validation",
		key: `org-validation:${organizationId}`,
		rule: RATE_LIMITS.orgValidation,
	},
];

const crawlCountsValidator = v.object({
	pending: v.number(),
	crawling: v.number(),
	completed: v.number(),
	failed: v.number(),
	cancelled: v.number(),
});

export const crawlDiagnosticsValidator = v.object({
	counts: crawlCountsValidator,
	total: v.number(),
	capped: v.boolean(),
	latestStartedAt: v.union(v.number(), v.null()),
	latestCompletedAt: v.union(v.number(), v.null()),
	latestError: v.union(
		v.object({
			message: v.string(),
			at: v.number(),
		}),
		v.null(),
	),
});

export const ingestionDiagnosticsValidator = v.object({
	reembedRequired: v.boolean(),
	activeReembed: v.union(
		v.object({
			processed: v.number(),
			failed: v.number(),
			attempts: v.number(),
			lastError: v.union(v.string(), v.null()),
			startedAt: v.number(),
			nextRunAt: v.number(),
		}),
		v.null(),
	),
	latestRevisionAt: v.union(v.number(), v.null()),
});

export const rateLimitDiagnosticsValidator = v.object({
	activeBuckets: v.number(),
	throttledBuckets: v.number(),
	buckets: v.array(
		v.object({
			name: v.string(),
			count: v.number(),
			limit: v.number(),
			windowMs: v.number(),
			windowStart: v.union(v.number(), v.null()),
			active: v.boolean(),
			throttled: v.boolean(),
		}),
	),
});

export const providerDiagnosticsValidator = v.object({
	ai: v.object({
		provider: aiProviderValidator,
		model: v.string(),
		embeddingProvider: embeddingProviderValidator,
		embeddingModel: v.string(),
		embeddingDimension: v.number(),
		keys: v.object({
			google: v.boolean(),
			openai: v.boolean(),
			anthropic: v.boolean(),
		}),
		hasApiKey: v.boolean(),
		embeddingHasApiKey: v.boolean(),
		customBaseUrl: v.boolean(),
		strictGrounded: v.boolean(),
		retrievalThreshold: v.number(),
		reembedRequired: v.boolean(),
		lastUpdatedAt: v.union(v.number(), v.null()),
	}),
	voice: v.object({
		configured: v.boolean(),
		updatedAt: v.union(v.number(), v.null()),
		assistantConfigured: v.boolean(),
		phoneNumberConfigured: v.boolean(),
		webhooks: v.object({
			total: v.number(),
			active: v.number(),
			lastUpdatedAt: v.union(v.number(), v.null()),
		}),
	}),
});

export const diagnosticsOverviewValidator = v.object({
	generatedAt: v.number(),
	crawl: crawlDiagnosticsValidator,
	ingestion: ingestionDiagnosticsValidator,
	rateLimits: rateLimitDiagnosticsValidator,
	providers: providerDiagnosticsValidator,
});
