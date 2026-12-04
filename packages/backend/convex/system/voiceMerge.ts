import { type Infer, v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery } from "../_generated/server";
import { answerLanguageValidator } from "../lib/languageDetection";
import { resolveVoiceCallTicket } from "../lib/voiceCallTicket";
import { findVoiceMerge, requireContactSession } from "../lib/voiceMergeStore";
import {
	MAX_MERGE_CHUNKS,
	VOICE_LOCK_KEY,
	voiceLockThreadId,
	voiceTranscriptEntryValidator,
} from "../lib/voiceTranscript";
import {
	requirePendingMessageRequest,
	touchMessageRequest,
} from "./messageRequests";

const readyResultValidator = v.object({
	status: v.literal("ready"),
	conversationId: v.id("conversations"),
	threadId: v.string(),
	nextChunk: v.number(),
	mergedMessages: v.number(),
	chunkCount: v.number(),
});

const beginResultValidator = v.union(
	readyResultValidator,
	v.object({
		status: v.literal("merged"),
		conversationId: v.id("conversations"),
		threadId: v.string(),
		mergedMessages: v.number(),
	}),
	v.object({ status: v.literal("stale") }),
	v.object({ status: v.literal("target_unavailable") }),
	v.object({ status: v.literal("conversation_mismatch") }),
	v.object({ status: v.literal("ticket_invalid") }),
	v.object({ status: v.literal("snapshot_required") }),
);

const mergeChunkValidator = v.object({
	chunkIndex: v.number(),
	chunkHash: v.string(),
	entries: v.array(voiceTranscriptEntryValidator),
});

type BeginResult = Infer<typeof beginResultValidator>;

export const beginMerge = internalMutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
		claimToken: v.string(),
		conversationId: v.optional(v.id("conversations")),
		transcriptHash: v.optional(v.string()),
		chunkHashes: v.optional(v.array(v.string())),
		chunks: v.optional(v.array(v.array(voiceTranscriptEntryValidator))),
		language: v.optional(answerLanguageValidator),
	},
	returns: beginResultValidator,
	handler: async (ctx, args): Promise<BeginResult> => {
		const session = await requireContactSession(ctx, args.contactSessionId);

		const threadId = voiceLockThreadId(args.contactSessionId, args.callId);
		const lock = await requirePendingMessageRequest(
			ctx,
			threadId,
			VOICE_LOCK_KEY,
			args.claimToken,
		);
		if (!lock) return { status: "stale" as const };

		const now = Date.now();
		const existing = await findVoiceMerge(
			ctx,
			args.contactSessionId,
			args.callId,
		);

		const ticket = await resolveVoiceCallTicket(
			ctx,
			{ ticket: args.callTicket, contactSessionId: session._id },
			{ allowExpired: existing !== null },
		);
		if (
			ticket &&
			ticket.callId !== undefined &&
			ticket.callId !== args.callId
		) {
			return { status: "ticket_invalid" as const };
		}
		if (
			ticket?.conversationId &&
			args.conversationId &&
			ticket.conversationId !== args.conversationId
		) {
			return { status: "conversation_mismatch" as const };
		}

		if (existing) {
			if (
				existing.organizationId !== session.organizationId ||
				existing.callTicket !== args.callTicket
			) {
				return { status: "ticket_invalid" as const };
			}
			if (
				ticket?.conversationId &&
				ticket.conversationId !== existing.conversationId
			) {
				return { status: "conversation_mismatch" as const };
			}
			if (
				args.conversationId &&
				args.conversationId !== existing.conversationId
			) {
				return { status: "conversation_mismatch" as const };
			}
			if (existing.status === "merged") {
				return {
					status: "merged" as const,
					conversationId: existing.conversationId,
					threadId: existing.threadId,
					mergedMessages: existing.mergedMessages,
				};
			}
			if (existing.status === "target_unavailable") {
				return { status: "target_unavailable" as const };
			}
			const conversation = await ctx.db.get(existing.conversationId);
			if (!conversation || conversation.status === "resolved") {
				return { status: "target_unavailable" as const };
			}
			if (
				existing.chunkCount !== existing.chunkHashes.length ||
				existing.chunkCount > MAX_MERGE_CHUNKS
			) {
				return { status: "target_unavailable" as const };
			}
			await ctx.db.patch(existing._id, {
				claimToken: args.claimToken,
				heartbeatAt: now,
				updatedAt: now,
			});
			await touchMessageRequest(ctx, lock._id, now);
			return {
				status: "ready" as const,
				conversationId: existing.conversationId,
				threadId: existing.threadId,
				nextChunk: existing.nextChunk,
				mergedMessages: existing.mergedMessages,
				chunkCount: existing.chunkCount,
			};
		}

		if (!ticket) {
			return { status: "ticket_invalid" as const };
		}
		if (ticket.callId === undefined) {
			await ctx.db.patch(ticket._id, { callId: args.callId });
		}

		const chunks = args.chunks;
		const chunkHashes = args.chunkHashes;
		if (
			!chunks ||
			!chunkHashes ||
			!args.transcriptHash ||
			!args.language ||
			chunks.length === 0 ||
			chunks.length > MAX_MERGE_CHUNKS ||
			chunks.length !== chunkHashes.length ||
			chunks.some((chunk, index) => chunk.length === 0 || !chunkHashes[index])
		) {
			return { status: "snapshot_required" as const };
		}

		let conversationId = ticket.conversationId ?? args.conversationId;
		if (conversationId) {
			const conversation = await ctx.db.get(conversationId);
			if (
				!conversation ||
				conversation.contactSessionId !== session._id ||
				conversation.organizationId !== session.organizationId ||
				conversation.status === "resolved"
			) {
				return { status: "target_unavailable" as const };
			}
		} else {
			conversationId = await ctx.runMutation(
				internal.system.channelConversations.createForChannel,
				{
					contactSessionId: session._id,
					organizationId: session.organizationId,
				},
			);
		}

		const conversation = await ctx.db.get(conversationId);
		if (!conversation) {
			return { status: "target_unavailable" as const };
		}

		const mergeId = await ctx.db.insert("voiceMerges", {
			contactSessionId: session._id,
			organizationId: session.organizationId,
			callId: args.callId,
			callTicket: args.callTicket,
			conversationId,
			threadId: conversation.threadId,
			language: args.language,
			transcriptHash: args.transcriptHash,
			chunkHashes,
			chunkCount: chunks.length,
			nextChunk: 0,
			mergedMessages: 0,
			status: "merging",
			claimToken: args.claimToken,
			heartbeatAt: now,
			createdAt: now,
			updatedAt: now,
		});
		for (let index = 0; index < chunks.length; index += 1) {
			const entries = chunks[index];
			const chunkHash = chunkHashes[index];
			if (!entries || !chunkHash) {
				throw new Error("Voice transcript snapshot is incomplete");
			}
			await ctx.db.insert("voiceMergeChunks", {
				mergeId,
				chunkIndex: index,
				chunkHash,
				entries,
			});
		}
		await touchMessageRequest(ctx, lock._id, now);

		return {
			status: "ready" as const,
			conversationId,
			threadId: conversation.threadId,
			nextChunk: 0,
			mergedMessages: 0,
			chunkCount: chunks.length,
		};
	},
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
