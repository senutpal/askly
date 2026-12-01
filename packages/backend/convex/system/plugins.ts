import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { pluginDocValidator, pluginServiceValidator } from "../lib/validators";

export const upsert = internalMutation({
	args: {
		service: pluginServiceValidator,
		organizationId: v.string(),
		secretContent: v.string(),
		iv: v.string(),
		authTag: v.string(),
		keyVersion: v.optional(v.string()),
	},
	returns: v.null(),
	async handler(ctx, args) {
		const existingPlugin = await ctx.db
			.query("plugins")
			.withIndex("by_organization_id_and_service", (q) =>
				q.eq("organizationId", args.organizationId).eq("service", args.service),
			)
			.first();

		const encrypted = {
			secretContent: args.secretContent,
			iv: args.iv,
			authTag: args.authTag,
			...(args.keyVersion === undefined ? {} : { keyVersion: args.keyVersion }),
			updatedAt: Date.now(),
		};

		if (existingPlugin) {
			await ctx.db.patch(existingPlugin._id, encrypted);
		} else {
			await ctx.db.insert("plugins", {
				organizationId: args.organizationId,
				service: args.service,
				...encrypted,
			});
		}

		return null;
	},
});

export const getByOrganizationIdAndService = internalQuery({
	args: {
		service: pluginServiceValidator,
		organizationId: v.string(),
	},
	returns: v.union(pluginDocValidator, v.null()),
	handler: async (ctx, args) => {
		return await ctx.db
			.query("plugins")
			.withIndex("by_organization_id_and_service", (q) =>
				q.eq("organizationId", args.organizationId).eq("service", args.service),
			)
			.first();
	},
});

export const listByService = internalQuery({
	args: {
		service: pluginServiceValidator,
	},
	returns: v.array(pluginDocValidator),
	handler: async (ctx, args) => {
		return await ctx.db
			.query("plugins")
			.withIndex("by_service", (q) => q.eq("service", args.service))
			.collect();
	},
});
