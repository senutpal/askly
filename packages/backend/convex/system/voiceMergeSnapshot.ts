import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { answerLanguageValidator } from "../lib/languageDetection";
import { findVoiceMerge, requireContactSession } from "../lib/voiceMergeStore";
import {
	MAX_MERGE_CHUNKS,
	voiceTranscriptEntryValidator,
} from "../lib/voiceTranscript";

const mergeChunkValidator = v.object({
	chunkIndex: v.number(),
	chunkHash: v.string(),
	entries: v.array(voiceTranscriptEntryValidator),
});

export const getMergeChunks = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(
		v.object({
			chunkCount: v.number(),
			language: answerLanguageValidator,
			chunks: v.array(mergeChunkValidator),
		}),
		v.null(),
	),
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const merge = await findVoiceMerge(ctx, args.contactSessionId, args.callId);
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket
		) {
			return null;
		}
		if (merge.chunkCount > MAX_MERGE_CHUNKS) return null;
		const rows = await ctx.db
			.query("voiceMergeChunks")
			.withIndex("by_merge_id_and_chunk_index", (q) =>
				q.eq("mergeId", merge._id),
			)
			.order("asc")
			.take(MAX_MERGE_CHUNKS + 1);
		if (rows.length !== merge.chunkCount) return null;
		return {
			chunkCount: merge.chunkCount,
			language: merge.language,
			chunks: rows.map((row) => ({
				chunkIndex: row.chunkIndex,
				chunkHash: row.chunkHash,
				entries: row.entries,
			})),
		};
	},
});
