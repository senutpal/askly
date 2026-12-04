import { type Infer, v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction, internalQuery } from "../_generated/server";
import { mergeSnapshotChunks } from "../lib/voiceChunkRunner";
import { materializeRemainingChunks } from "../lib/voiceMaterialize";
import { findVoiceMerge, requireContactSession } from "../lib/voiceMergeStore";
import { retryResultValidator } from "../lib/voiceRecoveryValidators";
import {
	MAX_CHUNKS_PER_RUN,
	VOICE_LOCK_KEY,
	voiceLockThreadId,
} from "../lib/voiceTranscript";

const recoveryValidator = v.object({
	conversationId: v.id("conversations"),
	threadId: v.string(),
	status: v.union(
		v.literal("merging"),
		v.literal("merged"),
		v.literal("target_unavailable"),
	),
	nextChunk: v.number(),
	chunkCount: v.number(),
	materializedChunks: v.number(),
	mergedMessages: v.number(),
	failureReason: v.optional(v.string()),
	partialInConversation: v.boolean(),
});

export const inspectVoiceMerge = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(recoveryValidator, v.null()),
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const merge = await findVoiceMerge(ctx, session._id, args.callId);
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket
		) {
			return null;
		}
		const materializedChunks = merge.materializedChunks?.length ?? 0;
		const partialInConversation =
			merge.status === "merged" ||
			materializedChunks > 0 ||
			merge.mergedMessages > 0;
		return {
			conversationId: merge.conversationId,
			threadId: merge.threadId,
			status: merge.status,
			nextChunk: merge.nextChunk,
			chunkCount: merge.chunkCount,
			materializedChunks,
			mergedMessages: merge.mergedMessages,
			...(merge.failureReason ? { failureReason: merge.failureReason } : {}),
			partialInConversation,
		};
	},
});

export const retryVoiceMergeFinish = internalAction({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: retryResultValidator,
	handler: async (ctx, args): Promise<Infer<typeof retryResultValidator>> => {
		const session = await ctx.runQuery(internal.system.contactSessions.getOne, {
			contactSessionId: args.contactSessionId,
		});
		if (!session || session.expiresAt < Date.now()) {
			return {
				status: "target_unavailable" as const,
				reason: "invalid_session",
			};
		}
		const threadId = voiceLockThreadId(session._id, args.callId);
		const claim = await ctx.runMutation(
			internal.system.messageRequests.claimMessageRequest,
			{
				threadId,
				key: VOICE_LOCK_KEY,
				contactSessionId: session._id,
			},
		);
		if (claim.status === "duplicate") {
			const recovery = await ctx.runQuery(
				internal.system.voiceRecovery.inspectVoiceMerge,
				{
					contactSessionId: session._id,
					callId: args.callId,
					callTicket: args.callTicket,
				},
			);
			if (recovery?.status === "merged") {
				return {
					status: "merged" as const,
					conversationId: recovery.conversationId,
					threadId: recovery.threadId,
					mergedMessages: recovery.mergedMessages,
				};
			}
			if (recovery?.status === "target_unavailable") {
				return {
					status: "target_unavailable" as const,
					reason: recovery.failureReason ?? "target_unavailable",
				};
			}
			return {
				status: "in_progress" as const,
				nextChunk: recovery?.nextChunk ?? 0,
				chunkCount: recovery?.chunkCount ?? 0,
				materializedChunks: recovery?.materializedChunks ?? 0,
				mergedMessages: recovery?.mergedMessages ?? 0,
				partialInConversation: recovery?.partialInConversation ?? false,
			};
		}
		const claimToken = claim.claimToken;
		const release = async () => {
			try {
				await ctx.runMutation(
					internal.system.messageRequests.releaseMessageRequest,
					{
						threadId,
						key: VOICE_LOCK_KEY,
						claimToken,
					},
				);
			} catch (error) {
				console.error("Failed to release voice merge lock", error);
			}
		};

		try {
			const recovery = await ctx.runQuery(
				internal.system.voiceRecovery.inspectVoiceMerge,
				{
					contactSessionId: session._id,
					callId: args.callId,
					callTicket: args.callTicket,
				},
			);
			if (!recovery) {
				await release();
				return {
					status: "target_unavailable" as const,
					reason: "merge_not_found",
				};
			}
			if (recovery.status === "merged") {
				await release();
				return {
					status: "merged" as const,
					conversationId: recovery.conversationId,
					threadId: recovery.threadId,
					mergedMessages: recovery.mergedMessages,
				};
			}
			if (recovery.status === "target_unavailable") {
				await release();
				return {
					status: "target_unavailable" as const,
					reason: recovery.failureReason ?? "target_unavailable",
				};
			}

			const bound = await ctx.runMutation(
				internal.system.voiceChunks.bindMergeClaim,
				{
					contactSessionId: session._id,
					callId: args.callId,
					callTicket: args.callTicket,
					claimToken,
				},
			);
			if (!bound) {
				await release();
				return {
					status: "target_unavailable" as const,
					reason: "merge_not_recoverable",
				};
			}

			const resumed = await mergeSnapshotChunks(
				ctx,
				{
					contactSessionId: session._id,
					callId: args.callId,
					callTicket: args.callTicket,
				},
				{
					conversationId: recovery.conversationId,
					nextChunk: recovery.nextChunk,
					chunkCount: recovery.chunkCount,
				},
				claimToken,
				release,
			);
			if (resumed) {
				if (resumed.status === "in_progress") {
					const latest = await ctx.runQuery(
						internal.system.voiceRecovery.inspectVoiceMerge,
						{
							contactSessionId: session._id,
							callId: args.callId,
							callTicket: args.callTicket,
						},
					);
					return {
						status: "in_progress" as const,
						nextChunk: latest?.nextChunk ?? recovery.nextChunk,
						chunkCount: latest?.chunkCount ?? recovery.chunkCount,
						materializedChunks:
							latest?.materializedChunks ?? recovery.materializedChunks,
						mergedMessages: latest?.mergedMessages ?? recovery.mergedMessages,
						partialInConversation:
							latest?.partialInConversation ?? recovery.partialInConversation,
					};
				}
				return {
					status: "target_unavailable" as const,
					reason:
						resumed.status === "failed"
							? resumed.reason
							: "merge_not_recoverable",
				};
			}

			const progress = await materializeRemainingChunks(
				ctx,
				{
					contactSessionId: session._id,
					callId: args.callId,
					callTicket: args.callTicket,
					conversationId: recovery.conversationId,
				},
				claimToken,
				MAX_CHUNKS_PER_RUN,
			);
			if (!progress.done) {
				await release();
				return {
					status: "in_progress" as const,
					nextChunk: progress.nextChunk,
					chunkCount: progress.chunkCount,
					materializedChunks: progress.materializedChunks,
					mergedMessages: progress.mergedMessages,
					partialInConversation:
						progress.materializedChunks > 0 || progress.mergedMessages > 0,
				};
			}

			const finished = await ctx.runMutation(
				internal.system.voiceChunks.finishMerge,
				{
					contactSessionId: session._id,
					callId: args.callId,
					callTicket: args.callTicket,
					claimToken,
				},
			);
			if (finished.status === "merged") {
				return {
					status: "merged" as const,
					conversationId: finished.conversationId,
					threadId: finished.threadId,
					mergedMessages: finished.mergedMessages,
				};
			}
			await release();
			if (finished.status === "target_unavailable") {
				return {
					status: "target_unavailable" as const,
					reason: "target_unavailable",
				};
			}
			return {
				status: "in_progress" as const,
				nextChunk: progress.nextChunk,
				chunkCount: progress.chunkCount,
				materializedChunks: progress.materializedChunks,
				mergedMessages: progress.mergedMessages,
				partialInConversation: true,
			};
		} catch (error) {
			console.error("Voice merge finish retry failed", error);
			await release();
			throw error;
		}
	},
});
