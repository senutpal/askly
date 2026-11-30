import { ConvexError, v } from "convex/values";
import { ErrorCodes } from "../lib/errors";
import { authedMutation, authedQuery } from "../lib/functions";
import {
	pluginServiceValidator,
	pluginSummaryValidator,
} from "../lib/validators";

export const remove = authedMutation({
	args: {
		service: v.literal("vapi"),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const existingPlugin = await ctx.db
			.query("plugins")
			.withIndex("by_organization_id_and_service", (q) =>
				q.eq("organizationId", ctx.orgId).eq("service", args.service),
			)
			.unique();

		if (!existingPlugin) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Plugin Not Found",
			});
		}

		await ctx.db.delete(existingPlugin._id);

		return null;
	},
});

export const getOne = authedQuery({
	args: {
		service: pluginServiceValidator,
	},
	returns: v.union(pluginSummaryValidator, v.null()),
	handler: async (ctx, args) => {
		const plugin = await ctx.db
			.query("plugins")
			.withIndex("by_organization_id_and_service", (q) =>
				q.eq("organizationId", ctx.orgId).eq("service", args.service),
			)
			.unique();

		return plugin ? { service: plugin.service } : null;
	},
});
