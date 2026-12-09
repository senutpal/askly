import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import type { ErasureStage } from "../lib/erasureJobTables";
import { writeErasedContributorTombstone } from "../lib/unansweredContributorTombs";

const JOB_BATCH = 50;
const STALE_MS = 30 * 60 * 1000;

export const beginConversationErasure = async (
	ctx: MutationCtx,
	conversation: {
		_id: Id<"conversations">;
		threadId: string;
		organizationId: string;
	},
): Promise<Id<"erasureJobs">> => {
	const existing = await ctx.db
		.query("erasureJobs")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", conversation._id),
		)
		.first();
	if (existing) return existing._id;

	await writeErasedContributorTombstone(ctx, {
		organizationId: conversation.organizationId,
		conversationId: conversation._id,
		threadId: conversation.threadId,
	});
	const now = Date.now();
	const jobId = await ctx.db.insert("erasureJobs", {
		scope: "conversation",
		organizationId: conversation.organizationId,
		conversationId: conversation._id,
		threadId: conversation.threadId,
		stages: ["voiceConversation", "extras"],
		createdAt: now,
		updatedAt: now,
	});
	await ctx.scheduler.runAfter(
		0,
		internal.system.voiceErasure.eraseVoiceConversation,
		{ conversationId: conversation._id, jobId },
	);
	await ctx.scheduler.runAfter(
		0,
		internal.system.eraseConversationExtras.eraseConversationExtras,
		{
			conversationId: conversation._id,
			threadId: conversation.threadId,
			organizationId: conversation.organizationId,
			jobId,
		},
	);
	return jobId;
};

export const beginContactSessionErasure = async (
	ctx: MutationCtx,
	session: { _id: Id<"contactSessions">; organizationId: string },
): Promise<Id<"erasureJobs">> => {
	const existing = await ctx.db
		.query("erasureJobs")
		.withIndex("by_contact_session_id", (q) =>
			q.eq("contactSessionId", session._id),
		)
		.first();
	if (existing) return existing._id;

	const now = Date.now();
	const jobId = await ctx.db.insert("erasureJobs", {
		scope: "contactSession",
		organizationId: session.organizationId,
		contactSessionId: session._id,
		stages: ["conversations", "voiceSession"],
		createdAt: now,
		updatedAt: now,
	});
	await ctx.scheduler.runAfter(
		0,
		internal.system.voiceErasure.eraseVoiceSession,
		{ contactSessionId: session._id, jobId },
	);
	return jobId;
};

export const completeErasureStage = async (
	ctx: MutationCtx,
	jobId: Id<"erasureJobs">,
	stage: ErasureStage,
) => {
	const job = await ctx.db.get(jobId);
	if (!job || !job.stages.includes(stage)) return;

	const stages = job.stages.filter((value) => value !== stage);
	if (stages.length === 0) {
		await ctx.db.delete(jobId);
		return;
	}

	await ctx.db.patch(jobId, { stages, updatedAt: Date.now() });
};

export const touchErasureJob = async (
	ctx: MutationCtx,
	jobId: Id<"erasureJobs"> | undefined,
) => {
	if (!jobId) return;
	const job = await ctx.db.get(jobId);
	if (job) await ctx.db.patch(jobId, { updatedAt: Date.now() });
};

export const retryStaleErasureJobs = internalMutation({
	args: {},
	returns: v.object({ retried: v.number() }),
	handler: async (ctx) => {
		const cutoff = Date.now() - STALE_MS;
		const jobs = await ctx.db
			.query("erasureJobs")
			.withIndex("by_updated_at", (q) => q.lt("updatedAt", cutoff))
			.take(JOB_BATCH);

		let retried = 0;
		for (const job of jobs) {
			for (const stage of job.stages) {
				if (stage === "voiceConversation" && job.conversationId) {
					await ctx.scheduler.runAfter(
						0,
						internal.system.voiceErasure.eraseVoiceConversation,
						{ conversationId: job.conversationId, jobId: job._id },
					);
					retried += 1;
				} else if (stage === "extras" && job.conversationId && job.threadId) {
					await ctx.scheduler.runAfter(
						0,
						internal.system.eraseConversationExtras.eraseConversationExtras,
						{
							conversationId: job.conversationId,
							threadId: job.threadId,
							organizationId: job.organizationId,
							jobId: job._id,
							scrubDigests: true,
						},
					);
					retried += 1;
				} else if (stage === "voiceSession" && job.contactSessionId) {
					await ctx.scheduler.runAfter(
						0,
						internal.system.voiceErasure.eraseVoiceSession,
						{
							contactSessionId: job.contactSessionId,
							jobId: job._id,
						},
					);
					retried += 1;
				} else if (stage === "conversations" && job.contactSessionId) {
					await ctx.scheduler.runAfter(
						0,
						internal.system.contactSessionErasure.eraseContactSessionData,
						{
							contactSessionId: job.contactSessionId,
							jobId: job._id,
						},
					);
					retried += 1;
				}
			}
			await ctx.db.patch(job._id, { updatedAt: Date.now() });
		}

		if (jobs.length === JOB_BATCH) {
			await ctx.scheduler.runAfter(
				0,
				internal.system.erasureJobs.retryStaleErasureJobs,
				{},
			);
		}

		return { retried };
	},
});
