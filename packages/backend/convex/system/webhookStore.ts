import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { webhookEventValidator } from "../lib/webhookEvents";

export const webhookEndpointDocValidator = v.object({
	_id: v.id("webhookEndpoints"),
	_creationTime: v.number(),
	organizationId: v.string(),
	name: v.optional(v.string()),
	url: v.string(),
	secretContent: v.string(),
	iv: v.string(),
	authTag: v.string(),
	keyVersion: v.optional(v.string()),
	events: v.array(webhookEventValidator),
	active: v.boolean(),
	createdAt: v.number(),
	updatedAt: v.number(),
});

export const listActive = internalQuery({
	args: { organizationId: v.string() },
	returns: v.array(webhookEndpointDocValidator),
	handler: async (ctx, args) => {
		const endpoints = await ctx.db
			.query("webhookEndpoints")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.collect();
		return endpoints.filter((endpoint) => endpoint.active);
	},
});

export const getOne = internalQuery({
	args: { endpointId: v.id("webhookEndpoints") },
	returns: v.union(webhookEndpointDocValidator, v.null()),
	handler: async (ctx, args) => {
		return await ctx.db.get(args.endpointId);
	},
});

export const listForOrganization = internalQuery({
	args: { organizationId: v.string() },
	returns: v.array(webhookEndpointDocValidator),
	handler: async (ctx, args) => {
		return await ctx.db
			.query("webhookEndpoints")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.collect();
	},
});

export const insert = internalMutation({
	args: {
		organizationId: v.string(),
		name: v.optional(v.string()),
		url: v.string(),
		secretContent: v.string(),
		iv: v.string(),
		authTag: v.string(),
		keyVersion: v.optional(v.string()),
		events: v.array(webhookEventValidator),
		active: v.boolean(),
		createdAt: v.number(),
		updatedAt: v.number(),
	},
	returns: v.id("webhookEndpoints"),
	handler: async (ctx, args) => {
		return await ctx.db.insert("webhookEndpoints", args);
	},
});

export const patch = internalMutation({
	args: {
		endpointId: v.id("webhookEndpoints"),
		name: v.optional(v.string()),
		url: v.optional(v.string()),
		secretContent: v.optional(v.string()),
		iv: v.optional(v.string()),
		authTag: v.optional(v.string()),
		keyVersion: v.optional(v.string()),
		events: v.optional(v.array(webhookEventValidator)),
		active: v.optional(v.boolean()),
		updatedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { endpointId } = args;
		await ctx.db.patch(endpointId, {
			...(args.name !== undefined ? { name: args.name } : {}),
			...(args.url !== undefined ? { url: args.url } : {}),
			...(args.secretContent !== undefined
				? { secretContent: args.secretContent }
				: {}),
			...(args.iv !== undefined ? { iv: args.iv } : {}),
			...(args.authTag !== undefined ? { authTag: args.authTag } : {}),
			...(args.keyVersion !== undefined ? { keyVersion: args.keyVersion } : {}),
			...(args.events !== undefined ? { events: args.events } : {}),
			...(args.active !== undefined ? { active: args.active } : {}),
			updatedAt: args.updatedAt,
		});
		return null;
	},
});
