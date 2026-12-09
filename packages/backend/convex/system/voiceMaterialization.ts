import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery } from "../_generated/server";
import { saveUntrustedVoiceTurn } from "../lib/voiceMaterialize";
import {
	findVoiceMerge,
	markVoiceMergeUnavailable,
	requireContactSession,
} from "../lib/voiceMergeStore";
import { VOICE_LOCK_KEY, voiceLockThreadId } from "../lib/voiceTranscript";
import {
	requirePendingMessageRequest,
	touchMessageRequest,
} from "./messageRequests";

const materializeResultValidator = v.union(
	v.object({
		status: v.literal("ok"),
		materialized: v.boolean(),
		mergedMessages: v.number(),
		materializedChunks: v.number(),
	}),
	v.object({ status: v.literal("stale") }),
	v.object({ status: v.literal("target_unavailable") }),
	v.object({ status: v.literal("transcript_changed") }),
);

const materializedCount = (merge: { materializedChunks?: number[] }) =>
	merge.materializedChunks?.length ?? 0;

export const materializeVoiceChunk = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
		chunkIndex: v.number(),
		claimToken: v.string(),
	},
	returns: materializeResultValidator,
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const threadId = voiceLockThreadId(args.contactSessionId, args.callId);
		const lock = await requirePendingMessageRequest(
			ctx,
			threadId,
			VOICE_LOCK_KEY,
			args.claimToken,
		);
		if (!lock) return { status: "stale" as const };

		const merge = await findVoiceMerge(ctx, args.contactSessionId, args.callId);
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket ||
			merge.conversationId !== args.conversationId
		) {
			return { status: "target_unavailable" as const };
		}
		if (merge.claimToken !== args.claimToken) {
			return { status: "stale" as const };
		}
		if (merge.status !== "merging" || merge.nextChunk < merge.chunkCount) {
			return { status: "stale" as const };
		}
		if (args.chunkIndex < 0 || args.chunkIndex >= merge.chunkCount) {
			return { status: "stale" as const };
		}

		const already = merge.materializedChunks ?? [];
		if (already.includes(args.chunkIndex)) {
			return {
				status: "ok" as const,
				materialized: false,
				mergedMessages: merge.mergedMessages,
				materializedChunks: already.length,
			};
		}

		const chunk = await ctx.db
			.query("voiceMergeChunks")
			.withIndex("by_merge_id_and_chunk_index", (q) =>
				q.eq("mergeId", merge._id).eq("chunkIndex", args.chunkIndex),
			)
			.unique();
		if (
			!chunk ||
			chunk.chunkIndex !== args.chunkIndex ||
			chunk.chunkHash !== merge.chunkHashes[args.chunkIndex]
		) {
			await markVoiceMergeUnavailable(ctx, merge._id, "transcript_changed");
			return { status: "transcript_changed" as const };
		}

		const conversation = await ctx.db.get(args.conversationId);
		if (
			!conversation ||
			conversation.contactSessionId !== session._id ||
			conversation.organizationId !== session.organizationId ||
			conversation.status === "resolved"
		) {
			await markVoiceMergeUnavailable(ctx, merge._id, "target_unavailable");
			return { status: "target_unavailable" as const };
		}

		let merged = merge.mergedMessages;
		let lastSaved: { text: string; role: "user"; at: number } | null = null;
		for (const item of chunk.entries) {
			const saved = await saveUntrustedVoiceTurn(ctx, conversation, {
				item,
				callId: merge.callId,
				chunkIndex: args.chunkIndex,
				language: merge.language,
			});
			if (saved) {
				merged += 1;
				lastSaved = { text: saved.text, role: "user", at: saved.at };
			}
		}

		const now = Date.now();
		const materializedChunks = [...already, args.chunkIndex].sort(
			(a, b) => a - b,
		);
		await ctx.db.patch(merge._id, {
			materializedChunks,
			mergedMessages: merged,
			heartbeatAt: now,
			updatedAt: now,
		});
		await touchMessageRequest(ctx, lock._id, now);

		if (lastSaved) {
			await ctx.runMutation(internal.system.conversations.updateLastMessage, {
				conversationId: conversation._id,
				...lastSaved,
			});
		}

		return {
			status: "ok" as const,
			materialized: true,
			mergedMessages: merged,
			materializedChunks: materializedChunks.length,
		};
	},
});

const progressValidator = v.object({
	status: v.union(
		v.literal("merging"),
		v.literal("merged"),
		v.literal("target_unavailable"),
	),
	failureReason: v.optional(v.string()),
	nextChunk: v.number(),
	chunkCount: v.number(),
	materializedChunks: v.number(),
	mergedMessages: v.number(),
});

export const getMaterializationProgress = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(progressValidator, v.null()),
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
			status: merge.status,
			...(merge.failureReason ? { failureReason: merge.failureReason } : {}),
			nextChunk: merge.nextChunk,
			chunkCount: merge.chunkCount,
			materializedChunks: materializedCount(merge),
			mergedMessages: merge.mergedMessages,
		};
	},
});

export const nextUnmaterializedChunk = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(v.number(), v.null()),
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const merge = await findVoiceMerge(ctx, args.contactSessionId, args.callId);
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket ||
			merge.nextChunk < merge.chunkCount
		) {
			return null;
		}
		const seen = new Set(merge.materializedChunks ?? []);
		for (let index = 0; index < merge.chunkCount; index += 1) {
			if (!seen.has(index)) return index;
		}
		return null;
	},
});
