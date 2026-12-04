import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { MAX_MERGE_CHUNKS } from "../lib/voiceTranscript";

const TICKET_RETENTION_MS = 24 * 60 * 60 * 1000;
const MERGE_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const TICKET_SCAN_LIMIT = 200;
const MERGE_SCAN_LIMIT = 8;
const CHUNK_SCAN_LIMIT = MAX_MERGE_CHUNKS + 1;
const TRANSCRIPT_SCAN_LIMIT = 8;

export const cleanupVoiceCallTickets = internalMutation({
	args: {},
	returns: v.object({ deleted: v.number() }),
	handler: async (ctx) => {
		const cutoff = Date.now() - TICKET_RETENTION_MS;
		const tickets = await ctx.db
			.query("voiceCallTickets")
			.withIndex("by_expires_at", (q) => q.lt("expiresAt", cutoff))
			.take(TICKET_SCAN_LIMIT);
		for (const ticket of tickets) {
			await ctx.db.delete(ticket._id);
		}
		return { deleted: tickets.length };
	},
});

export const cleanupVoiceMerges = internalMutation({
	args: {},
	returns: v.object({
		merges: v.number(),
		chunks: v.number(),
		transcripts: v.number(),
	}),
	handler: async (ctx) => {
		const cutoff = Date.now() - MERGE_RETENTION_MS;
		const merges = await ctx.db
			.query("voiceMerges")
			.withIndex("by_updated_at", (q) => q.lt("updatedAt", cutoff))
			.take(MERGE_SCAN_LIMIT);
		let chunks = 0;
		let transcripts = 0;
		let deletedMerges = 0;
		for (const merge of merges) {
			const rows = await ctx.db
				.query("voiceMergeChunks")
				.withIndex("by_merge_id_and_chunk_index", (q) =>
					q.eq("mergeId", merge._id),
				)
				.take(CHUNK_SCAN_LIMIT);
			for (const row of rows) {
				await ctx.db.delete(row._id);
				chunks += 1;
			}
			if (rows.length >= CHUNK_SCAN_LIMIT) continue;
			const records = await ctx.db
				.query("voiceTranscripts")
				.withIndex("by_merge_id", (q) => q.eq("mergeId", merge._id))
				.take(TRANSCRIPT_SCAN_LIMIT);
			for (const record of records) {
				await ctx.db.delete(record._id);
				transcripts += 1;
			}
			if (records.length >= TRANSCRIPT_SCAN_LIMIT) continue;
			await ctx.db.delete(merge._id);
			deletedMerges += 1;
		}
		return { merges: deletedMerges, chunks, transcripts };
	},
});
