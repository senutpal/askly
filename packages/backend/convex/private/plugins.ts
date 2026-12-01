import { ConvexError, v } from "convex/values";
import { auditActorFromIdentity } from "../lib/audit";
import { ErrorCodes } from "../lib/errors";
import { authedMutation, authedQuery } from "../lib/functions";
import { requireAdmin } from "../lib/rbac";
import { uniqueDoc } from "../lib/uniqueDoc";
import {
	pluginServiceValidator,
	pluginSummaryValidator,
} from "../lib/validators";
import { record } from "../system/audit";

export const remove = authedMutation({
	args: {
		service: v.literal("vapi"),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		requireAdmin(ctx);
		const existingPlugin = await uniqueDoc(
			ctx.db
				.query("plugins")
				.withIndex("by_organization_id_and_service", (q) =>
					q.eq("organizationId", ctx.orgId).eq("service", args.service),
				),
		);

		if (!existingPlugin) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Plugin Not Found",
			});
		}

		await ctx.db.delete(existingPlugin._id);
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "plugins.remove",
			actor: auditActorFromIdentity(ctx.identity),
			target: args.service,
		});

		return null;
	},
});

export const getOne = authedQuery({
	args: {
		service: pluginServiceValidator,
	},
	returns: v.union(pluginSummaryValidator, v.null()),
	handler: async (ctx, args) => {
		const plugin = await uniqueDoc(
			ctx.db
				.query("plugins")
				.withIndex("by_organization_id_and_service", (q) =>
					q.eq("organizationId", ctx.orgId).eq("service", args.service),
				),
		);

		return plugin ? { service: plugin.service } : null;
	},
});
