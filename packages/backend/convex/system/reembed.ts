import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";
import { internalMutation, internalQuery } from "../_generated/server";
import { embeddingSignature } from "../lib/aiProviders";
import { reembedJobValidator, SETTINGS_SCAN_LIMIT } from "../lib/reembed";
import { uniqueDoc } from "../lib/uniqueDoc";
import { resolveAiSettings } from "./ai/settings";

export const startJob = async (
	ctx: MutationCtx,
	organizationId: string,
): Promise<boolean> => {
	const settings = await uniqueDoc(
		ctx.db
			.query("aiSettings")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", organizationId),
			),
	);

	if (!settings?.reembedRequired || !settings.reembedFrom) return false;

	const existing = await ctx.db
		.query("reembedJobs")
		.withIndex("by_organization_id", (q) =>
			q.eq("organizationId", organizationId),
		)
		.first();

	if (existing) return false;

	const jobId = await ctx.db.insert("reembedJobs", {
		organizationId,
		source: settings.reembedFrom,
		targetSignature: embeddingSignature(resolveAiSettings(settings).embedding),
		cursor: null,
		processed: 0,
		failed: 0,
		attempts: 0,
		nextRunAt: Date.now(),
	});

	await ctx.scheduler.runAfter(
		0,
		internal.system.reembedWorker.processReembed,
		{
			jobId,
		},
	);

	return true;
};

export const scheduleReembeds = internalMutation({
	args: {},
	returns: v.number(),
	handler: async (ctx) => {
		const settings = await ctx.db
			.query("aiSettings")
			.withIndex("by_reembed_required", (q) => q.eq("reembedRequired", true))
			.take(SETTINGS_SCAN_LIMIT);

		let scheduled = 0;
		for (const item of settings) {
			if (await startJob(ctx, item.organizationId)) scheduled += 1;
		}
		return scheduled;
	},
});

export const startForOrganization = internalMutation({
	args: { organizationId: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
		await startJob(ctx, args.organizationId);
		return null;
	},
});

export const getJob = internalQuery({
	args: { jobId: v.id("reembedJobs") },
	returns: v.union(reembedJobValidator, v.null()),
	handler: async (ctx, args) => await ctx.db.get(args.jobId),
});

export const getActiveJob = internalQuery({
	args: { organizationId: v.string() },
	returns: v.union(reembedJobValidator, v.null()),
	handler: async (ctx, args) =>
		await ctx.db
			.query("reembedJobs")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.first(),
});

export const cancelJob = internalMutation({
	args: { jobId: v.id("reembedJobs") },
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.db.delete(args.jobId);
		return null;
	},
});

export const finishJob = internalMutation({
	args: {
		jobId: v.id("reembedJobs"),
		organizationId: v.string(),
		targetSignature: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.db.delete(args.jobId);
		const settings = await uniqueDoc(
			ctx.db
				.query("aiSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", args.organizationId),
				),
		);
		if (
			settings &&
			embeddingSignature({
				provider: settings.embeddingProvider,
				model: settings.embeddingModel,
				dimension: settings.embeddingDimension,
			}) === args.targetSignature
		) {
			await ctx.db.patch(settings._id, {
				reembedRequired: false,
				reembedFrom: undefined,
			});
		}
		return null;
	},
});
