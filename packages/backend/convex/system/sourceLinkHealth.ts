import { v } from "convex/values";
import { internal } from "../_generated/api";
import {
	internalAction,
	internalMutation,
	internalQuery,
} from "../_generated/server";
import { authedQuery } from "../lib/functions";
import {
	classifyLinkCheck,
	isSourceLinkCheckable,
	type SourceLinkHealth,
	sourceLinkHealthFields,
	sourceLinkHealthValidator,
} from "../lib/sourceLinkHealth";

const SOURCE_LINK_HEALTH_LIST_LIMIT = 200;

const sourceLinkHealthDocValidator = v.object({
	_id: v.id("sourceLinkHealth"),
	_creationTime: v.number(),
	...sourceLinkHealthFields,
});

export const getForUrl = internalQuery({
	args: { organizationId: v.string(), url: v.string() },
	returns: v.union(sourceLinkHealthDocValidator, v.null()),
	handler: async (ctx, args) => {
		return await ctx.db
			.query("sourceLinkHealth")
			.withIndex("by_organization_and_url", (q) =>
				q.eq("organizationId", args.organizationId).eq("url", args.url),
			)
			.unique();
	},
});

export const listForOrganization = authedQuery({
	args: {},
	returns: v.array(sourceLinkHealthDocValidator),
	handler: async (ctx) => {
		return await ctx.db
			.query("sourceLinkHealth")
			.withIndex("by_organization_id", (q) => q.eq("organizationId", ctx.orgId))
			.order("desc")
			.take(SOURCE_LINK_HEALTH_LIST_LIMIT);
	},
});

export const record = internalMutation({
	args: {
		organizationId: v.string(),
		url: v.string(),
		status: sourceLinkHealthValidator,
		httpStatus: v.optional(v.number()),
		error: v.optional(v.string()),
		lastCheckedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const existing = await ctx.db
			.query("sourceLinkHealth")
			.withIndex("by_organization_and_url", (q) =>
				q.eq("organizationId", args.organizationId).eq("url", args.url),
			)
			.unique();

		const lastOkAt =
			args.status === "ok" ? args.lastCheckedAt : existing?.lastOkAt;

		const fields = {
			organizationId: args.organizationId,
			url: args.url,
			status: args.status,
			lastCheckedAt: args.lastCheckedAt,
			...(args.httpStatus !== undefined ? { httpStatus: args.httpStatus } : {}),
			...(args.error ? { error: args.error } : {}),
			...(lastOkAt !== undefined ? { lastOkAt } : {}),
		};

		if (existing) {
			await ctx.db.replace(existing._id, fields);
		} else {
			await ctx.db.insert("sourceLinkHealth", fields);
		}

		return null;
	},
});

export const checkSourceLink = internalAction({
	args: { organizationId: v.string(), url: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
		if (!isSourceLinkCheckable(args.url)) return null;

		const probe = await ctx.runAction(internal.private.sourceLinkProbe.probe, {
			url: args.url,
		});
		const httpStatus = probe.status;
		const error = probe.error;

		const status: SourceLinkHealth = classifyLinkCheck(httpStatus, error);

		await ctx.runMutation(internal.system.sourceLinkHealth.record, {
			organizationId: args.organizationId,
			url: args.url,
			status,
			...(httpStatus !== undefined ? { httpStatus } : {}),
			...(error ? { error } : {}),
			lastCheckedAt: Date.now(),
		});

		return null;
	},
});
