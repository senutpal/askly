import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { auditActorFromIdentity } from "../lib/audit";
import { ErrorCodes } from "../lib/errors";
import { authedAction, authedMutation, authedQuery } from "../lib/functions";
import { requireAdmin } from "../lib/rbac";
import { webhookEventValidator } from "../lib/webhookEvents";
import { record } from "../system/audit";

const webhookSummaryValidator = v.object({
	_id: v.id("webhookEndpoints"),
	name: v.union(v.string(), v.null()),
	url: v.string(),
	events: v.array(webhookEventValidator),
	active: v.boolean(),
	createdAt: v.number(),
	updatedAt: v.number(),
});

export const list = authedQuery({
	args: {},
	returns: v.array(webhookSummaryValidator),
	handler: async (ctx) => {
		requireAdmin(ctx);
		const endpoints = await ctx.db
			.query("webhookEndpoints")
			.withIndex("by_organization_id", (q) => q.eq("organizationId", ctx.orgId))
			.collect();
		return endpoints.map((endpoint) => ({
			_id: endpoint._id,
			name: endpoint.name ?? null,
			url: endpoint.url,
			events: endpoint.events,
			active: endpoint.active,
			createdAt: endpoint.createdAt,
			updatedAt: endpoint.updatedAt,
		}));
	},
});

export const upsert = authedAction({
	args: {
		endpointId: v.optional(v.id("webhookEndpoints")),
		name: v.optional(v.string()),
		url: v.string(),
		secret: v.optional(v.string()),
		events: v.array(webhookEventValidator),
		active: v.boolean(),
	},
	returns: v.object({
		endpointId: v.id("webhookEndpoints"),
		generatedSecret: v.optional(v.string()),
	}),
	handler: async (
		ctx,
		args,
	): Promise<{
		endpointId: Id<"webhookEndpoints">;
		generatedSecret?: string;
	}> => {
		requireAdmin(ctx);

		if (args.endpointId !== undefined) {
			const existing: Doc<"webhookEndpoints"> | null = await ctx.runQuery(
				internal.system.webhookStore.getOne,
				{ endpointId: args.endpointId },
			);
			if (!existing || existing.organizationId !== ctx.orgId) {
				throw new ConvexError({
					code: ErrorCodes.NOT_FOUND,
					message: "Webhook endpoint not found",
				});
			}
		}

		const result: {
			endpointId: Id<"webhookEndpoints">;
			generatedSecret?: string;
		} = await ctx.runAction(internal.system.webhookSecrets.upsert, {
			organizationId: ctx.orgId,
			...(args.endpointId === undefined ? {} : { endpointId: args.endpointId }),
			...(args.name === undefined ? {} : { name: args.name }),
			url: args.url,
			...(args.secret === undefined ? {} : { secret: args.secret }),
			events: args.events,
			active: args.active,
		});

		await record(ctx, {
			organizationId: ctx.orgId,
			action: "webhookEndpoints.upsert",
			actor: auditActorFromIdentity(ctx.identity),
			target: result.endpointId,
		});

		return result;
	},
});

export const remove = authedMutation({
	args: { endpointId: v.id("webhookEndpoints") },
	returns: v.null(),
	handler: async (ctx, args) => {
		requireAdmin(ctx);
		const existing = await ctx.db.get(args.endpointId);
		if (!existing || existing.organizationId !== ctx.orgId) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Webhook endpoint not found",
			});
		}

		await ctx.db.delete(args.endpointId);
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "webhookEndpoints.remove",
			actor: auditActorFromIdentity(ctx.identity),
			target: args.endpointId,
		});

		return null;
	},
});
