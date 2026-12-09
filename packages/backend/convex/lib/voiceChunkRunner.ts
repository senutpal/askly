import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import type { AnswerLanguage } from "./languageDetection";
import { failedVoiceMerge, type VoiceMergeResult } from "./voiceMergeResult";
import {
	MAX_CHUNKS_PER_RUN,
	type VoiceTranscriptEntry,
} from "./voiceTranscript";

type VoiceSnapshot = {
	chunkCount: number;
	language: AnswerLanguage;
	chunks: {
		chunkIndex: number;
		chunkHash: string;
		entries: VoiceTranscriptEntry[];
	}[];
};

type SnapshotArgs = {
	contactSessionId: Id<"contactSessions">;
	callId: string;
	callTicket: string;
};

const releaseAndFail = async (
	release: () => Promise<void>,
	reason: string,
	retryable = false,
): Promise<VoiceMergeResult> => {
	await release();
	return failedVoiceMerge(reason, retryable);
};

export const mergeSnapshotChunks = async (
	ctx: ActionCtx,
	args: SnapshotArgs,
	begin: {
		conversationId: Id<"conversations">;
		nextChunk: number;
		chunkCount: number;
	},
	claimToken: string,
	release: () => Promise<void>,
): Promise<VoiceMergeResult | null> => {
	let snapshot: VoiceSnapshot | null;
	try {
		snapshot = await ctx.runQuery(
			internal.system.voiceMergeSnapshot.getMergeChunks,
			{
				contactSessionId: args.contactSessionId,
				callId: args.callId,
				callTicket: args.callTicket,
			},
		);
	} catch {
		return await releaseAndFail(
			release,
			"Voice transcript snapshot is temporarily unavailable.",
			true,
		);
	}
	if (
		!snapshot ||
		snapshot.chunkCount !== begin.chunkCount ||
		snapshot.chunks.length !== begin.chunkCount
	) {
		return await releaseAndFail(
			release,
			"Voice transcript snapshot is inconsistent.",
			false,
		);
	}

	let nextChunk = begin.nextChunk;
	const end = Math.min(snapshot.chunks.length, nextChunk + MAX_CHUNKS_PER_RUN);
	for (let index = nextChunk; index < end; index += 1) {
		const chunk = snapshot.chunks[index];
		if (!chunk || chunk.chunkIndex !== index) {
			return await releaseAndFail(
				release,
				"Voice transcript snapshot is inconsistent.",
				false,
			);
		}
		const merged = await ctx.runMutation(
			internal.system.voiceChunks.mergeChunk,
			{
				conversationId: begin.conversationId,
				contactSessionId: args.contactSessionId,
				callId: args.callId,
				callTicket: args.callTicket,
				chunkIndex: index,
				chunkHash: chunk.chunkHash,
				claimToken,
				language: snapshot.language,
				entries: chunk.entries,
			},
		);
		if (merged.status === "stale") {
			await release();
			return { status: "in_progress" as const };
		}
		if (merged.status === "transcript_changed") {
			return await releaseAndFail(
				release,
				"Voice transcript snapshot is inconsistent.",
				false,
			);
		}
		if (merged.status === "target_unavailable") {
			return await releaseAndFail(
				release,
				"The conversation is no longer available for this call.",
				false,
			);
		}
		nextChunk = merged.nextChunk;
	}

	if (nextChunk < snapshot.chunks.length) {
		await release();
		return { status: "in_progress" as const };
	}
	return null;
};
