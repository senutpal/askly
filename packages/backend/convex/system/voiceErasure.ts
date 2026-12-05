import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { MAX_MERGE_CHUNKS } from "../lib/voiceTranscript";
import { completeErasureStage, touchErasureJob } from "./erasureJobs";

const CHUNK_SCAN_LIMIT = MAX_MERGE_CHUNKS + 1;
const TRANSCRIPT_ERASE_BATCH = 8;
const MERGE_ERASE_BATCH = 4;
const TICKET_ERASE_BATCH = 16;

export interface VoiceEraseProgress {
	done: boolean;
	transcripts: number;
	merges: number;
	chunks: number;
	tickets: number;
}

const emptyProgress = (): VoiceEraseProgress => ({
	done: true,
	transcripts: 0,
	merges: 0,
	chunks: 0,
	tickets: 0,
});

const deleteMergeChunks = async (
	ctx: MutationCtx,
	mergeId: Id<"voiceMerges">,
): Promise<number> => {
	const rows = await ctx.db
		.query("voiceMergeChunks")
		.withIndex("by_merge_id_and_chunk_index", (q) => q.eq("mergeId", mergeId))
		.take(CHUNK_SCAN_LIMIT);
	for (const row of rows) {
		await ctx.db.delete(row._id);
	}
	return rows.length;
};

const eraseMerges = async (
	ctx: MutationCtx,
	merges: {
		_id: Id<"voiceMerges">;
	}[],
	progress: VoiceEraseProgress,
) => {
	let completed = 0;
	for (const merge of merges) {
		const chunks = await deleteMergeChunks(ctx, merge._id);
		progress.chunks += chunks;
		if (chunks >= CHUNK_SCAN_LIMIT) continue;
		await ctx.db.delete(merge._id);
		progress.merges += 1;
		completed += 1;
	}
	return completed;
};

export const eraseVoiceConversationBatch = async (
	ctx: MutationCtx,
	conversationId: Id<"conversations">,
): Promise<VoiceEraseProgress> => {
	const progress = emptyProgress();
	const transcripts = await ctx.db
		.query("voiceTranscripts")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", conversationId),
		)
		.take(TRANSCRIPT_ERASE_BATCH);
	for (const transcript of transcripts) {
		await ctx.db.delete(transcript._id);
		progress.transcripts += 1;
	}

	const merges = await ctx.db
		.query("voiceMerges")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", conversationId),
		)
		.take(MERGE_ERASE_BATCH);
	await eraseMerges(ctx, merges, progress);

	const remainingTranscripts = await ctx.db
		.query("voiceTranscripts")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", conversationId),
		)
		.take(1);
	const remainingMerges = await ctx.db
		.query("voiceMerges")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", conversationId),
		)
		.take(1);
	progress.done =
		remainingTranscripts.length === 0 && remainingMerges.length === 0;
	return progress;
};

export const eraseVoiceSessionBatch = async (
	ctx: MutationCtx,
	contactSessionId: Id<"contactSessions">,
): Promise<VoiceEraseProgress> => {
	const progress = emptyProgress();
	const tickets = await ctx.db
		.query("voiceCallTickets")
		.withIndex("by_contact_session_id", (q) =>
			q.eq("contactSessionId", contactSessionId),
		)
		.take(TICKET_ERASE_BATCH);
	for (const ticket of tickets) {
		await ctx.db.delete(ticket._id);
		progress.tickets += 1;
	}

	const merges = await ctx.db
		.query("voiceMerges")
		.withIndex("by_contact_session_id_and_call_id", (q) =>
			q.eq("contactSessionId", contactSessionId),
		)
		.take(MERGE_ERASE_BATCH);
	await eraseMerges(ctx, merges, progress);

	const transcripts = await ctx.db
		.query("voiceTranscripts")
		.withIndex("by_contact_session_id", (q) =>
			q.eq("contactSessionId", contactSessionId),
		)
		.take(TRANSCRIPT_ERASE_BATCH);
	for (const transcript of transcripts) {
		await ctx.db.delete(transcript._id);
		progress.transcripts += 1;
	}

	const remainingTickets = await ctx.db
		.query("voiceCallTickets")
		.withIndex("by_contact_session_id", (q) =>
			q.eq("contactSessionId", contactSessionId),
		)
		.take(1);
	const remainingMerges = await ctx.db
		.query("voiceMerges")
		.withIndex("by_contact_session_id_and_call_id", (q) =>
			q.eq("contactSessionId", contactSessionId),
		)
		.take(1);
	const remainingTranscripts = await ctx.db
		.query("voiceTranscripts")
		.withIndex("by_contact_session_id", (q) =>
			q.eq("contactSessionId", contactSessionId),
		)
		.take(1);
	progress.done =
		remainingTickets.length === 0 &&
		remainingMerges.length === 0 &&
		remainingTranscripts.length === 0;
	return progress;
};

export const eraseVoiceConversation = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		jobId: v.optional(v.id("erasureJobs")),
	},
	returns: v.object({
		done: v.boolean(),
		transcripts: v.number(),
		merges: v.number(),
		chunks: v.number(),
		tickets: v.number(),
	}),
	handler: async (ctx, args) => {
		const progress = await eraseVoiceConversationBatch(
			ctx,
			args.conversationId,
		);
		if (!progress.done) {
			await touchErasureJob(ctx, args.jobId);
			await ctx.scheduler.runAfter(
				0,
				internal.system.voiceErasure.eraseVoiceConversation,
				{ conversationId: args.conversationId, jobId: args.jobId },
			);
		} else if (args.jobId) {
			await completeErasureStage(ctx, args.jobId, "voiceConversation");
		}
		return progress;
	},
});

export const eraseVoiceSession = internalMutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		jobId: v.optional(v.id("erasureJobs")),
	},
	returns: v.object({
		done: v.boolean(),
		transcripts: v.number(),
		merges: v.number(),
		chunks: v.number(),
		tickets: v.number(),
	}),
	handler: async (ctx, args) => {
		const progress = await eraseVoiceSessionBatch(ctx, args.contactSessionId);
		if (!progress.done) {
			await touchErasureJob(ctx, args.jobId);
			await ctx.scheduler.runAfter(
				0,
				internal.system.voiceErasure.eraseVoiceSession,
				{ contactSessionId: args.contactSessionId, jobId: args.jobId },
			);
		} else if (args.jobId) {
			await completeErasureStage(ctx, args.jobId, "voiceSession");
		}
		return progress;
	},
});
