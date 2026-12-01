import { v } from "convex/values";
import { internal } from "../_generated/api";
import { auditActorFromIdentity } from "../lib/audit";
import { authedAction } from "../lib/functions";
import { requireAdmin } from "../lib/rbac";
import { pluginServiceValidator, secretValidator } from "../lib/validators";
import { record } from "../system/audit";

export const upsert = authedAction({
	args: {
		service: pluginServiceValidator,
		value: secretValidator,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		requireAdmin(ctx);
		await ctx.runAction(internal.system.secrets.upsert, {
			service: args.service,
			organizationId: ctx.orgId,
			text: args.value,
		});
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "secrets.upsert",
			actor: auditActorFromIdentity(ctx.identity),
			target: args.service,
		});

		return null;
	},
});
