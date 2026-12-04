import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";
import {
	emptyConversationCounts,
	upsertConversationStats,
} from "../lib/conversationStats";
import { eraseVoiceSessionBatch } from "./voiceErasure";

const SESSION_SCAN_LIMIT = 200;
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const STOPPED_JOB_SCAN_LIMIT = 50;
const TERMINAL_JOB_BATCH = 20;
const CRAWL_RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
const CRAWL_STALE_MS = 20 * 60 * 1000;
const PENDING_JOB_STALE_MS = 10 * 60 * 1000;
const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000;
const RATE_LIMIT_BATCH = 500;
const CHALLENGE_SCAN_LIMIT = 200;
const RESULT_DELETE_BATCH = 10;
const STATS_COUNT_CHUNK = 512;

const conversationCountsValidator = v.object({
	unresolved: v.number(),
	escalated: v.number(),
	resolved: v.number(),
});

export const cleanupExpiredContactSessions = internalMutation({
	args: {},
	returns: v.object({ scanned: v.number(), deleted: v.number() }),
	handler: async (ctx) => {
		const cutoff = Date.now() - SESSION_MAX_AGE_MS;
		const expired = await ctx.db
			.query("contactSessions")
			.withIndex("by_expires_at", (q) => q.lt("expiresAt", cutoff))
			.take(SESSION_SCAN_LIMIT);

		let deleted = 0;
		for (const session of expired) {
			const conversation = await ctx.db
				.query("conversations")
				.withIndex("by_contact_session_id", (q) =>
					q.eq("contactSessionId", session._id),
				)
				.first();

			if (conversation) continue;

			const voice = await eraseVoiceSessionBatch(ctx, session._id);
			if (!voice.done) {
				await ctx.scheduler.runAfter(
					0,
					internal.system.voiceErasure.eraseVoiceSession,
					{ contactSessionId: session._id },
				);
			}
			await ctx.db.delete(session._id);
			deleted += 1;
		}

		return { scanned: expired.length, deleted };
	},
});

export const failStaleCrawlJobs = internalMutation({
	args: {},
	returns: v.object({ failed: v.number() }),
	handler: async (ctx) => {
		const now = Date.now();
		const crawlingCutoff = now - CRAWL_STALE_MS;
		const pendingCutoff = now - PENDING_JOB_STALE_MS;

		let failed = 0;
		for (const status of ["crawling", "pending"] as const) {
			const jobs = await ctx.db
				.query("crawlJobs")
				.withIndex("by_status", (q) => q.eq("status", status))
				.take(STOPPED_JOB_SCAN_LIMIT);
			const cutoff = status === "crawling" ? crawlingCutoff : pendingCutoff;

			for (const job of jobs) {
				if (job.startedAt > cutoff) continue;

				await ctx.db.patch(job._id, {
					status: "failed",
					error:
						status === "crawling" ? "Crawl timed out" : "Crawl failed to start",
					completedAt: now,
				});
				failed += 1;
			}
		}

		return { failed };
	},
});

export const cleanupOldCrawlData = internalMutation({
	args: {},
	returns: v.object({ queued: v.number() }),
	handler: async (ctx) => {
		const cutoff = Date.now() - CRAWL_RETENTION_MS;
		let queued = 0;

		for (const status of ["completed", "failed", "cancelled"] as const) {
			const jobs = await ctx.db
				.query("crawlJobs")
				.withIndex("by_status", (q) => q.eq("status", status))
				.take(STOPPED_JOB_SCAN_LIMIT);

			for (const job of jobs) {
				if (queued >= TERMINAL_JOB_BATCH) return { queued };
				if (job.startedAt > cutoff) continue;

				await ctx.scheduler.runAfter(
					0,
					internal.system.maintenance.deleteCrawlJobBatch,
					{ jobId: job._id },
				);
				queued += 1;
			}
		}

		return { queued };
	},
});

export const deleteCrawlJobBatch = internalMutation({
	args: { jobId: v.id("crawlJobs") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const job = await ctx.db.get(args.jobId);
		if (!job) return null;

		if (job.status === "pending" || job.status === "crawling") return null;

		const results = await ctx.db
			.query("crawlResults")
			.withIndex("by_job_id", (q) => q.eq("jobId", args.jobId))
			.take(RESULT_DELETE_BATCH);

		if (results.length > 0) {
			for (const result of results) {
				await ctx.db.delete(result._id);
			}
			await ctx.scheduler.runAfter(
				0,
				internal.system.maintenance.deleteCrawlJobBatch,
				{ jobId: args.jobId },
			);
			return null;
		}

		await ctx.db.delete(args.jobId);
		return null;
	},
});

export const cleanupRateLimits = internalMutation({
	args: {},
	returns: v.object({ deleted: v.number() }),
	handler: async (ctx) => {
		const cutoff = Date.now() - RATE_LIMIT_RETENTION_MS;
		const stale = await ctx.db
			.query("rateLimits")
			.withIndex("by_window_start", (q) => q.lt("windowStart", cutoff))
			.take(RATE_LIMIT_BATCH);

		for (const bucket of stale) {
			await ctx.db.delete(bucket._id);
		}

		return { deleted: stale.length };
	},
});

export const cleanupExpiredChallenges = internalMutation({
	args: {},
	returns: v.object({ deleted: v.number() }),
	handler: async (ctx) => {
		const expired = await ctx.db
			.query("widgetChallenges")
			.withIndex("by_expires_at", (q) => q.lt("expiresAt", Date.now()))
			.take(CHALLENGE_SCAN_LIMIT);

		for (const challenge of expired) {
			await ctx.db.delete(challenge._id);
		}

		return { deleted: expired.length };
	},
});

export const reconcileConversationStats = internalMutation({
	args: { afterOrganizationId: v.optional(v.string()) },
	returns: v.object({ started: v.boolean() }),
	handler: async (ctx, args) => {
		const after = args.afterOrganizationId;
		const next = after
			? await ctx.db
					.query("conversations")
					.withIndex("by_organization_id", (q) => q.gt("organizationId", after))
					.first()
			: await ctx.db
					.query("conversations")
					.withIndex("by_organization_id")
					.first();

		if (!next) return { started: false };

		await ctx.scheduler.runAfter(
			0,
			internal.system.maintenance.reconcileOrganizationStats,
			{
				organizationId: next.organizationId,
				counts: emptyConversationCounts(),
				conversationCursor: null,
			},
		);

		return { started: true };
	},
});

export const reconcileOrganizationStats = internalMutation({
	args: {
		organizationId: v.string(),
		counts: conversationCountsValidator,
		conversationCursor: v.union(v.string(), v.null()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const page = await ctx.db
			.query("conversations")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.paginate({
				cursor: args.conversationCursor,
				numItems: STATS_COUNT_CHUNK,
			});

		const counts = { ...args.counts };
		for (const conversation of page.page) {
			counts[conversation.status] += 1;
		}

		if (!page.isDone) {
			await ctx.scheduler.runAfter(
				0,
				internal.system.maintenance.reconcileOrganizationStats,
				{
					organizationId: args.organizationId,
					counts,
					conversationCursor: page.continueCursor,
				},
			);
			return null;
		}

		await upsertConversationStats(ctx, args.organizationId, counts);
		await ctx.scheduler.runAfter(
			0,
			internal.system.maintenance.reconcileConversationStats,
			{ afterOrganizationId: args.organizationId },
		);

		return null;
	},
});
