import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { mergeSnapshotChunks } from "./voiceChunkRunner";
import { materializeRemainingChunks } from "./voiceMaterialize";
import {
	failedVoiceMerge,
	type PreparedVoiceMerge,
	prepareVoiceMerge,
	recordInvalidVoiceAttempt,
	releaseVoiceLock,
	type VoiceMergeResult,
} from "./voiceMergeResult";
import {
	MAX_CHUNKS_PER_RUN,
	VOICE_LOCK_KEY,
	voiceLockThreadId,
} from "./voiceTranscript";

export interface VoiceMergeArgs {
	contactSessionId: Id<"contactSessions">;
	conversationId?: Id<"conversations">;
	callId: string;
	callTicket: string;
}

const releaseAndFail = async (
	release: () => Promise<void>,
	reason: string,
	retryable = false,
): Promise<VoiceMergeResult> => {
	await release();
	return failedVoiceMerge(reason, retryable);
};

export const runVoiceMerge = async (
	ctx: ActionCtx,
	args: VoiceMergeArgs,
): Promise<VoiceMergeResult> => {
	const session = await ctx.runQuery(internal.system.contactSessions.getOne, {
		contactSessionId: args.contactSessionId,
	});

	if (!session || session.expiresAt < Date.now()) {
		const allowed = await recordInvalidVoiceAttempt(ctx, args.contactSessionId);
		return failedVoiceMerge(
			allowed
				? "Voice call could not be verified."
				: "Too many invalid voice call attempts. Please try again later.",
		);
	}

	const existing = await ctx.runQuery(internal.system.voice.getMergeStatus, {
		contactSessionId: args.contactSessionId,
		callId: args.callId,
		callTicket: args.callTicket,
	});
	if (existing) {
		if (
			args.conversationId &&
			args.conversationId !== existing.conversationId
		) {
			return failedVoiceMerge(
				"This call is already bound to another conversation.",
			);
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
			return failedVoiceMerge(
				"The conversation is no longer available for this call.",
			);
		}
	}

	let prepared: PreparedVoiceMerge | undefined;
	if (!existing) {
		const ticket = await ctx.runQuery(internal.system.voiceTickets.resolve, {
			ticket: args.callTicket,
			contactSessionId: args.contactSessionId,
			allowExpired: true,
		});
		if (!ticket) {
			const allowed = await recordInvalidVoiceAttempt(
				ctx,
				args.contactSessionId,
			);
			return failedVoiceMerge(
				allowed
					? "Voice call could not be verified."
					: "Too many invalid voice call attempts. Please try again later.",
			);
		}
		if (ticket.callId !== undefined && ticket.callId !== args.callId) {
			return failedVoiceMerge("Voice call could not be verified.");
		}
		if (
			args.conversationId &&
			ticket.conversationId &&
			args.conversationId !== ticket.conversationId
		) {
			return failedVoiceMerge(
				"This call is already bound to another conversation.",
			);
		}
		let outcome: Awaited<ReturnType<typeof prepareVoiceMerge>>;
		try {
			outcome = await prepareVoiceMerge(ctx, {
				contactSessionId: args.contactSessionId,
				callId: args.callId,
				assistantId: ticket.assistantId,
				organizationId: ticket.organizationId,
				ticket: ticket.ticket,
				ticketCreatedAt: ticket.createdAt,
				ticketExpiresAt: ticket.expiresAt,
			});
		} catch {
			return failedVoiceMerge("Voice provider error.", true);
		}
		if ("result" in outcome) return outcome.result;
		prepared = outcome.prepared;
	}

	const threadId = voiceLockThreadId(args.contactSessionId, args.callId);
	const lock = await ctx.runMutation(
		internal.system.messageRequests.claimMessageRequest,
		{
			threadId,
			key: VOICE_LOCK_KEY,
			contactSessionId: args.contactSessionId,
		},
	);
	if (lock.status === "duplicate") {
		if (!lock.completed) return { status: "in_progress" as const };
		const completed = await ctx.runQuery(internal.system.voice.getMergeStatus, {
			contactSessionId: args.contactSessionId,
			callId: args.callId,
			callTicket: args.callTicket,
		});
		if (completed?.status === "merged") {
			return {
				status: "merged" as const,
				conversationId: completed.conversationId,
				threadId: completed.threadId,
				mergedMessages: completed.mergedMessages,
			};
		}
		return failedVoiceMerge("The voice merge state is unavailable.");
	}

	const claimToken = lock.claimToken;
	const release = () => releaseVoiceLock(ctx, threadId, claimToken);

	try {
		const begin = await ctx.runMutation(internal.system.voiceMerge.beginMerge, {
			contactSessionId: args.contactSessionId,
			callId: args.callId,
			callTicket: args.callTicket,
			claimToken,
			...(args.conversationId ? { conversationId: args.conversationId } : {}),
			...(prepared
				? {
						chunks: prepared.chunks,
						chunkHashes: prepared.chunkHashes,
						transcriptHash: prepared.transcriptHash,
						language: prepared.language,
					}
				: {}),
		});
		if (begin.status === "stale") {
			return { status: "in_progress" as const };
		}
		if (begin.status === "merged") {
			await release();
			return {
				status: "merged" as const,
				conversationId: begin.conversationId,
				threadId: begin.threadId,
				mergedMessages: begin.mergedMessages,
			};
		}
		if (begin.status === "conversation_mismatch") {
			return await releaseAndFail(
				release,
				"This call is already bound to another conversation.",
			);
		}
		if (begin.status === "ticket_invalid") {
			return await releaseAndFail(release, "Voice call could not be verified.");
		}
		if (begin.status === "target_unavailable") {
			return await releaseAndFail(
				release,
				"The conversation is no longer available for this call.",
			);
		}
		if (begin.status === "snapshot_required") {
			return await releaseAndFail(
				release,
				"Voice transcript snapshot could not be created.",
			);
		}

		const chunkResult = await mergeSnapshotChunks(
			ctx,
			args,
			begin,
			claimToken,
			release,
		);
		if (chunkResult) return chunkResult;

		const progress = await materializeRemainingChunks(
			ctx,
			{
				contactSessionId: args.contactSessionId,
				callId: args.callId,
				callTicket: args.callTicket,
				conversationId: begin.conversationId,
			},
			claimToken,
			MAX_CHUNKS_PER_RUN,
		);
		if (progress.status === "target_unavailable") {
			return await releaseAndFail(
				release,
				"The conversation is no longer available for this call.",
			);
		}
		if (!progress.done) {
			await release();
			return { status: "in_progress" as const };
		}

		const finished = await ctx.runMutation(
			internal.system.voiceChunks.finishMerge,
			{
				contactSessionId: args.contactSessionId,
				callId: args.callId,
				callTicket: args.callTicket,
				claimToken,
			},
		);
		if (finished.status === "stale") {
			return { status: "in_progress" as const };
		}
		if (finished.status === "incomplete") {
			await release();
			return { status: "in_progress" as const };
		}
		if (finished.status === "target_unavailable") {
			return await releaseAndFail(
				release,
				"The conversation is no longer available for this call.",
			);
		}
		return {
			status: "merged" as const,
			conversationId: finished.conversationId,
			threadId: finished.threadId,
			mergedMessages: finished.mergedMessages,
		};
	} catch (error) {
		console.error("Voice merge failed", error);
		await release();
		return failedVoiceMerge(
			"Voice transcript merge failed. Please try again.",
			true,
		);
	}
};
