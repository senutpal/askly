import { ConvexError } from "convex/values";
import type { MutationCtx } from "../_generated/server";
import { ErrorCodes } from "./errors";
import { uniqueDoc } from "./uniqueDoc";

export type RateLimitRule = {
	limit: number;
	windowMs: number;
};

export const RATE_LIMITS = {
	messagePerSession: { limit: 20, windowMs: 60_000 },
	messagePerOrganization: { limit: 600, windowMs: 60_000 },
	voiceMergePerSession: { limit: 60, windowMs: 60_000 },
	voiceMergePerOrganization: { limit: 600, windowMs: 60_000 },
	voiceTicketPerSession: { limit: 10, windowMs: 60_000 },
	voiceTicketPerOrganization: { limit: 180, windowMs: 60_000 },
	voiceInvalidPerSession: { limit: 10, windowMs: 60_000 },
	contactSessionPerOrganization: { limit: 300, windowMs: 60_000 },
	orgValidation: { limit: 20, windowMs: 60_000 },
	conversationPerSession: { limit: 10, windowMs: 60_000 },
	crawlStartPerOrganization: { limit: 10, windowMs: 3_600_000 },
	crawlImportPerOrganization: { limit: 20, windowMs: 3_600_000 },
	challengePerOrganization: { limit: 30, windowMs: 60_000 },
	uploadPerOrganization: { limit: 60, windowMs: 60_000 },
	rollingMessagePerOrganization: { limit: 2_000, windowMs: 86_400_000 },
} as const satisfies Record<string, RateLimitRule>;

export async function consumeRateLimit(
	ctx: MutationCtx,
	key: string,
	rule: RateLimitRule,
): Promise<void> {
	const now = Date.now();
	const existing = await uniqueDoc(
		ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)),
	);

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
			code: ErrorCodes.RATE_LIMITED,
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

export async function consumeRollingBudget(
	ctx: MutationCtx,
	key: string,
	rule: RateLimitRule,
): Promise<void> {
	const now = Date.now();
	const existing = await uniqueDoc(
		ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)),
	);

	if (!existing) {
		await ctx.db.insert("rateLimits", { key, windowStart: now, count: 1 });
		return;
	}

	const elapsed = Math.max(0, now - existing.windowStart);
	const decayed = Math.max(
		0,
		existing.count - (elapsed / rule.windowMs) * rule.limit,
	);
	const count = decayed + 1;

	if (count > rule.limit) {
		throw new ConvexError({
			code: ErrorCodes.RATE_LIMITED,
			message: "Organization message limit reached. Please try again later.",
			retryAfterMs: Math.ceil(
				((count - rule.limit) / rule.limit) * rule.windowMs,
			),
		});
	}

	await ctx.db.patch(existing._id, { windowStart: now, count });
}
