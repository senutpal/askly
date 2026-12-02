import { v } from "convex/values";
import { auditActorFromIdentity } from "../lib/audit";
import { authedMutation, authedQuery } from "../lib/functions";
import { proactiveTriggersValidator } from "../lib/proactiveTriggerValidators";
import { requireAdmin } from "../lib/rbac";
import { uniqueDoc } from "../lib/uniqueDoc";
import {
	defaultSuggestionsValidator,
	vapiSettingsValidator,
	widgetSettingsDocValidator,
} from "../lib/validators";
import { widgetThemingValidator } from "../lib/widgetThemingValidators";
import { record } from "../system/audit";

export const upsert = authedMutation({
	args: {
		greetMessage: v.string(),
		defaultSuggestions: defaultSuggestionsValidator,
		vapiSettings: vapiSettingsValidator,
		theming: v.optional(widgetThemingValidator),
		proactiveTriggers: v.optional(proactiveTriggersValidator),
	},
	returns: v.union(widgetSettingsDocValidator, v.null()),
	handler: async (ctx, args) => {
		const updatedAt = Date.now();
		const includeTheming = args.theming !== undefined;
		const includeProactiveTriggers = args.proactiveTriggers !== undefined;
		if (includeTheming || includeProactiveTriggers) {
			requireAdmin(ctx);
		}
		const existingWidgetSettings = await uniqueDoc(
			ctx.db
				.query("widgetSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", ctx.orgId),
				),
		);

		if (existingWidgetSettings) {
			await ctx.db.patch(existingWidgetSettings._id, {
				greetMessage: args.greetMessage,
				defaultSuggestions: args.defaultSuggestions,
				vapiSettings: args.vapiSettings,
				...(includeTheming ? { theming: args.theming } : {}),
				...(includeProactiveTriggers
					? { proactiveTriggers: args.proactiveTriggers }
					: {}),
				updatedAt,
			});
			await record(ctx, {
				organizationId: ctx.orgId,
				action: "widgetSettings.upsert",
				actor: auditActorFromIdentity(ctx.identity),
				target: "widgetSettings",
			});
			return await ctx.db.get(existingWidgetSettings._id);
		}

		const newId = await ctx.db.insert("widgetSettings", {
			organizationId: ctx.orgId,
			greetMessage: args.greetMessage,
			defaultSuggestions: args.defaultSuggestions,
			vapiSettings: args.vapiSettings,
			...(includeTheming ? { theming: args.theming } : {}),
			...(includeProactiveTriggers
				? { proactiveTriggers: args.proactiveTriggers }
				: {}),
			updatedAt,
		});
		await record(ctx, {
			organizationId: ctx.orgId,
			action: "widgetSettings.upsert",
			actor: auditActorFromIdentity(ctx.identity),
			target: "widgetSettings",
		});
		return await ctx.db.get(newId);
	},
});

export const getOne = authedQuery({
	args: {},
	returns: v.union(widgetSettingsDocValidator, v.null()),
	handler: async (ctx) => {
		return await uniqueDoc(
			ctx.db
				.query("widgetSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", ctx.orgId),
				),
		);
	},
});
