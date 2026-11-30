import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { ErrorCodes } from "../lib/errors";
import { consumeRateLimit, RATE_LIMITS } from "../lib/rateLimit";

const CHALLENGE_TTL_MS = 60_000;

const challengeValidator = v.object({
	token: v.string(),
	expiresAt: v.number(),
});

export const issue = mutation({
	args: {
		organizationId: v.string(),
	},
	returns: challengeValidator,
	handler: async (ctx, args) => {
		const widgetSettings = await ctx.db
			.query("widgetSettings")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.first();

		if (!widgetSettings) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Organization not found",
			});
		}

		await consumeRateLimit(
			ctx,
			`challenge:org:${args.organizationId}`,
			RATE_LIMITS.challengePerOrganization,
		);

		const token = crypto.randomUUID();
		const expiresAt = Date.now() + CHALLENGE_TTL_MS;

		await ctx.db.insert("widgetChallenges", {
			organizationId: args.organizationId,
			token,
			expiresAt,
		});

		return { token, expiresAt };
	},
});
