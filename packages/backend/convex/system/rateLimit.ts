import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { consumeRateLimits, consumeRollingBudget } from "../lib/rateLimit";

const bucketValidator = v.object({
	key: v.string(),
	limit: v.number(),
	windowMs: v.number(),
});

export const consume = internalMutation({
	args: {
		key: v.string(),
		limit: v.number(),
		windowMs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await consumeRateLimits(ctx, [{ key: args.key, rule: args }]);
		return null;
	},
});

export const consumeMany = internalMutation({
	args: {
		buckets: v.array(bucketValidator),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await consumeRateLimits(
			ctx,
			args.buckets.map((bucket) => ({
				key: bucket.key,
				rule: { limit: bucket.limit, windowMs: bucket.windowMs },
			})),
		);
		return null;
	},
});

export const consumeRolling = internalMutation({
	args: {
		key: v.string(),
		limit: v.number(),
		windowMs: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await consumeRollingBudget(ctx, args.key, args);
		return null;
	},
});
