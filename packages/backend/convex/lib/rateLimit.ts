import { ConvexError } from "convex/values";
import type { MutationCtx } from "../_generated/server";

export type RateLimitRule = {
	limit: number;
	windowMs: number;
};

export const RATE_LIMITS = {
	messagePerSession: { limit: 20, windowMs: 60_000 },
	messagePerOrganization: { limit: 600, windowMs: 60_000 },
	contactSessionPerOrganization: { limit: 300, windowMs: 60_000 },
	conversationPerSession: { limit: 10, windowMs: 60_000 },
	crawlStartPerOrganization: { limit: 10, windowMs: 3_600_000 },
	crawlImportPerOrganization: { limit: 20, windowMs: 3_600_000 },
} as const satisfies Record<string, RateLimitRule>;

export async function consumeRateLimit(
	ctx: MutationCtx,
	key: string,
	rule: RateLimitRule,
): Promise<void> {
	const now = Date.now();
	const existing = await ctx.db
		.query("rateLimits")
		.withIndex("by_key", (q) => q.eq("key", key))
		.unique();

	if (!existing || now - existing.windowStart >= rule.windowMs) {
		if (existing) {
			await ctx.db.patch(existing._id, { windowStart: now, count: 1 });
		} else {
			await ctx.db.insert("rateLimits", {
				key,
				windowStart: now,
				count: 1,
			});
		}
		return;
	}

	if (existing.count >= rule.limit) {
		throw new ConvexError({
			code: "RATE_LIMITED",
			message: "Too many requests. Please wait a moment and try again.",
			retryAfterMs: existing.windowStart + rule.windowMs - now,
		});
	}

	await ctx.db.patch(existing._id, { count: existing.count + 1 });
}

export async function consumeRateLimits(
	ctx: MutationCtx,
	buckets: Array<{ key: string; rule: RateLimitRule }>,
): Promise<void> {
	for (const bucket of buckets) {
		await consumeRateLimit(ctx, bucket.key, bucket.rule);
	}
}
