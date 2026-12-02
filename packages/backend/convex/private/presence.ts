import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { authedMutation, authedQuery } from "../lib/functions";
import { operatorPresenceStatusValidator } from "../lib/operatorPresenceValidators";
import { uniqueDoc } from "../lib/uniqueDoc";

const presenceResultValidator = v.object({
	status: operatorPresenceStatusValidator,
	lastSeenAt: v.number(),
});

const findPresence = async (
	ctx: QueryCtx | MutationCtx,
	organizationId: string,
	userId: string,
) =>
	await uniqueDoc(
		ctx.db
			.query("operatorPresence")
			.withIndex("by_organization_and_user", (q) =>
				q.eq("organizationId", organizationId).eq("userId", userId),
			),
	);

const writePresence = async (
	ctx: MutationCtx,
	existing: Doc<"operatorPresence"> | null,
	args: {
		organizationId: string;
		userId: string;
		status: "available" | "away";
		lastSeenAt: number;
	},
) => {
	if (existing) {
		await ctx.db.patch(existing._id, {
			status: args.status,
			lastSeenAt: args.lastSeenAt,
		});
		return;
	}
	await ctx.db.insert("operatorPresence", args);
};

export const heartbeat = authedMutation({
	args: { status: v.optional(operatorPresenceStatusValidator) },
	returns: presenceResultValidator,
	handler: async (ctx, args) => {
		const existing = await findPresence(ctx, ctx.orgId, ctx.userId);
		const status = args.status ?? existing?.status ?? "available";
		const lastSeenAt = Date.now();
		await writePresence(ctx, existing, {
			organizationId: ctx.orgId,
			userId: ctx.userId,
			status,
			lastSeenAt,
		});
		return { status, lastSeenAt };
	},
});

export const setStatus = authedMutation({
	args: { status: operatorPresenceStatusValidator },
	returns: presenceResultValidator,
	handler: async (ctx, args) => {
		const existing = await findPresence(ctx, ctx.orgId, ctx.userId);
		const lastSeenAt = Date.now();
		await writePresence(ctx, existing, {
			organizationId: ctx.orgId,
			userId: ctx.userId,
			status: args.status,
			lastSeenAt,
		});
		return { status: args.status, lastSeenAt };
	},
});

export const getMine = authedQuery({
	args: {},
	returns: v.union(presenceResultValidator, v.null()),
	handler: async (ctx) => {
		const existing = await findPresence(ctx, ctx.orgId, ctx.userId);
		if (!existing) return null;
		return { status: existing.status, lastSeenAt: existing.lastSeenAt };
	},
});
