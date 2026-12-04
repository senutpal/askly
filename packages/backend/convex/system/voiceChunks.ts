import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { answerLanguageValidator } from "../lib/languageDetection";
import { findVoiceMerge, requireContactSession } from "../lib/voiceMergeStore";
import {
	VOICE_LOCK_KEY,
	voiceLockThreadId,
	voiceTranscriptEntryValidator,
} from "../lib/voiceTranscript";
import {
	requirePendingMessageRequest,
	touchMessageRequest,
} from "./messageRequests";

const chunkResultValidator = v.union(
	v.object({ status: v.literal("merged"), nextChunk: v.number() }),
	v.object({ status: v.literal("stale") }),
	v.object({ status: v.literal("target_unavailable") }),
	v.object({ status: v.literal("transcript_changed") }),
);

const finishResultValidator = v.union(
	v.object({
		status: v.literal("merged"),
		conversationId: v.id("conversations"),
		threadId: v.string(),
		mergedMessages: v.number(),
	}),
	v.object({ status: v.literal("stale") }),
	v.object({ status: v.literal("incomplete") }),
	v.object({ status: v.literal("target_unavailable") }),
);

const allMaterialized = (merge: {
	chunkCount: number;
	materializedChunks?: number[];
}) => {
	const seen = new Set(merge.materializedChunks ?? []);
	if (seen.size < merge.chunkCount) return false;
	for (let index = 0; index < merge.chunkCount; index += 1) {
		if (!seen.has(index)) return false;
	}
	return true;
};

export const mergeChunk = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
		chunkIndex: v.number(),
		chunkHash: v.string(),
		claimToken: v.string(),
		language: answerLanguageValidator,
		entries: v.array(voiceTranscriptEntryValidator),
	},
	returns: chunkResultValidator,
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
		if (merge.status !== "merging" || merge.nextChunk !== args.chunkIndex) {
			return { status: "stale" as const };
		}
		if (merge.chunkHashes[args.chunkIndex] !== args.chunkHash) {
			return { status: "transcript_changed" as const };
		}

		const conversation = await ctx.db.get(args.conversationId);
		if (
			!conversation ||
			conversation.contactSessionId !== session._id ||
			conversation.organizationId !== session.organizationId ||
			conversation.status === "resolved"
		) {
			return { status: "target_unavailable" as const };
		}

		const now = Date.now();
		await ctx.db.patch(merge._id, {
			nextChunk: args.chunkIndex + 1,
			heartbeatAt: now,
			updatedAt: now,
		});
		await touchMessageRequest(ctx, lock._id, now);

		return { status: "merged" as const, nextChunk: args.chunkIndex + 1 };
	},
});

const markTargetUnavailable = async (
	ctx: MutationCtx,
	mergeId: Id<"voiceMerges">,
	reason: string,
) => {
	try {
		await ctx.db.patch(mergeId, {
			status: "target_unavailable",
			failureReason: reason,
			updatedAt: Date.now(),
		});
	} catch (error) {
		console.error("Failed to mark voice merge target unavailable", error);
	}
};

export const finishMerge = internalMutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
		claimToken: v.string(),
	},
	returns: finishResultValidator,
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
			merge.callTicket !== args.callTicket
		) {
			return { status: "target_unavailable" as const };
		}
		if (merge.claimToken !== args.claimToken) {
			return { status: "stale" as const };
		}

		const conversation = await ctx.db.get(merge.conversationId);
		if (
			!conversation ||
			conversation.contactSessionId !== session._id ||
			conversation.organizationId !== session.organizationId ||
			conversation.status === "resolved"
		) {
			if (merge.status !== "merged") {
				await markTargetUnavailable(ctx, merge._id, "target_unavailable");
			}
			return { status: "target_unavailable" as const };
		}

		if (merge.status === "merged") {
			await ctx.db.delete(lock._id);
			return {
				status: "merged" as const,
				conversationId: merge.conversationId,
				threadId: merge.threadId,
				mergedMessages: merge.mergedMessages,
			};
		}

		if (merge.nextChunk < merge.chunkCount || !allMaterialized(merge)) {
			return { status: "incomplete" as const };
		}

		const chunks = await ctx.db
			.query("voiceMergeChunks")
			.withIndex("by_merge_id_and_chunk_index", (q) =>
				q.eq("mergeId", merge._id),
			)
			.order("asc")
			.take(merge.chunkCount);
		const entries = chunks.flatMap((chunk) => chunk.entries);

		const alreadyRecorded = await ctx.db
			.query("voiceTranscripts")
			.withIndex("by_merge_id", (q) => q.eq("mergeId", merge._id))
			.unique();
		if (!alreadyRecorded) {
			await ctx.db.insert("voiceTranscripts", {
				conversationId: conversation._id,
				threadId: conversation.threadId,
				organizationId: conversation.organizationId,
				contactSessionId: conversation.contactSessionId,
				callId: merge.callId,
				mergeId: merge._id,
				language: merge.language,
				transcriptHash: merge.transcriptHash,
				entries,
				trust: "untrusted_voice",
				source: "voice",
				createdAt: Date.now(),
			});
		}

		const now = Date.now();
		await ctx.db.patch(merge._id, {
			status: "merged",
			mergedMessages: merge.mergedMessages,
			heartbeatAt: now,
			updatedAt: now,
		});
		await ctx.db.delete(lock._id);

		if (conversation.status === "escalated") {
			await ctx.runMutation(internal.system.handoffPackets.generate, {
				threadId: conversation.threadId,
			});
		}

		return {
			status: "merged" as const,
			conversationId: merge.conversationId,
			threadId: merge.threadId,
			mergedMessages: merge.mergedMessages,
		};
	},
});
