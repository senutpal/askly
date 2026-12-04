import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { paginationResultValidator } from "../lib/validatorsPagination";
import { findVoiceMerge, requireContactSession } from "../lib/voiceMergeStore";

export const getMergeStatus = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(
		v.object({
			conversationId: v.id("conversations"),
			threadId: v.string(),
			status: v.union(
				v.literal("merging"),
				v.literal("merged"),
				v.literal("target_unavailable"),
			),
			nextChunk: v.number(),
			chunkCount: v.number(),
			mergedMessages: v.number(),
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
		return {
			conversationId: merge.conversationId,
			threadId: merge.threadId,
			status: merge.status,
			nextChunk: merge.nextChunk,
			chunkCount: merge.chunkCount,
			mergedMessages: merge.mergedMessages,
		};
	},
});

const voiceTranscriptRecordValidator = v.object({
	callId: v.string(),
	language: v.string(),
	transcriptHash: v.string(),
	trust: v.literal("untrusted_voice"),
	source: v.literal("voice"),
	createdAt: v.number(),
	entries: v.array(
		v.object({
			role: v.union(v.literal("user"), v.literal("assistant")),
			text: v.string(),
			startTurn: v.boolean(),
		}),
	),
});

export const getVoiceTranscripts = internalQuery({
	args: {
		threadId: v.string(),
		paginationOpts: paginationOptsValidator,
	},
	returns: paginationResultValidator(voiceTranscriptRecordValidator),
	handler: async (ctx, args) => {
		const result = await ctx.db
			.query("voiceTranscripts")
			.withIndex("by_thread_id", (q) => q.eq("threadId", args.threadId))
			.order("desc")
			.paginate(args.paginationOpts);
		return {
			page: result.page.map((row) => ({
				callId: row.callId,
				language: row.language,
				transcriptHash: row.transcriptHash,
				trust: row.trust,
				source: row.source,
				createdAt: row.createdAt,
				entries: row.entries,
			})),
			isDone: result.isDone,
			continueCursor: result.continueCursor,
		};
	},
});
