import { type Infer, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { type AnswerLanguage, detectLanguage } from "./languageDetection";
import { RATE_LIMITS } from "./rateLimit";
import { isVapiCredentials } from "./validators";
import { loadVoiceCall } from "./voiceProvider";
import {
	chunkTranscript,
	transcriptSnapshotHashes,
	VOICE_LOCK_KEY,
	type VoiceTranscriptEntry,
} from "./voiceTranscript";

export const mergeResultValidator = v.union(
	v.object({
		status: v.literal("merged"),
		conversationId: v.id("conversations"),
		threadId: v.string(),
		mergedMessages: v.number(),
	}),
	v.object({ status: v.literal("pending") }),
	v.object({ status: v.literal("empty") }),
	v.object({ status: v.literal("in_progress") }),
	v.object({
		status: v.literal("failed"),
		retryable: v.boolean(),
		reason: v.string(),
	}),
);

export type VoiceMergeResult = Infer<typeof mergeResultValidator>;

export const failedVoiceMerge = (reason: string, retryable = false) => ({
	status: "failed" as const,
	retryable,
	reason,
});

export const releaseVoiceLock = async (
	ctx: ActionCtx,
	threadId: string,
	claimToken: string,
) => {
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

export const recordInvalidVoiceAttempt = async (
	ctx: ActionCtx,
	contactSessionId: Id<"contactSessions">,
) => {
	try {
		await ctx.runMutation(internal.system.rateLimit.consumeMany, {
			buckets: [
				{
					key: `voice:invalid:${contactSessionId}`,
					...RATE_LIMITS.voiceInvalidPerSession,
				},
			],
		});
		return true;
	} catch {
		return false;
	}
};

export type PreparedVoiceMerge = {
	chunks: VoiceTranscriptEntry[][];
	chunkHashes: string[];
	transcriptHash: string;
	language: AnswerLanguage;
};

export const prepareVoiceMerge = async (
	ctx: ActionCtx,
	args: {
		contactSessionId: Id<"contactSessions">;
		callId: string;
		assistantId: string;
		organizationId: string;
		ticket: string;
		ticketCreatedAt: number;
		ticketExpiresAt: number;
	},
): Promise<{ prepared: PreparedVoiceMerge } | { result: VoiceMergeResult }> => {
	let secret: unknown;
	try {
		secret = await ctx.runAction(
			internal.system.secrets.getByOrganizationIdAndService,
			{ organizationId: args.organizationId, service: "vapi" },
		);
	} catch {
		return {
			result: failedVoiceMerge("Voice provider is not configured.", false),
		};
	}
	if (!isVapiCredentials(secret)) {
		return {
			result: failedVoiceMerge(
				"Voice provider configuration is incomplete.",
				false,
			),
		};
	}
	const assistantId = args.assistantId.trim();
	if (assistantId.length === 0) {
		return {
			result: failedVoiceMerge("Voice assistant is not configured.", false),
		};
	}

	let loaded: Awaited<ReturnType<typeof loadVoiceCall>>;
	try {
		loaded = await loadVoiceCall({
			token: secret.privateApiKey,
			callId: args.callId,
			expected: {
				assistantId,
				ticket: args.ticket,
				ticketCreatedAt: args.ticketCreatedAt,
				ticketExpiresAt: args.ticketExpiresAt,
			},
		});
	} catch {
		return { result: failedVoiceMerge("Voice provider error.", true) };
	}

	if (loaded.kind === "pending") {
		return { result: { status: "pending" } };
	}
	if (loaded.kind === "unavailable") {
		return {
			result: failedVoiceMerge(
				"Voice transcript is temporarily unavailable.",
				true,
			),
		};
	}
	if (loaded.kind === "invalid") {
		const allowed = await recordInvalidVoiceAttempt(ctx, args.contactSessionId);
		return {
			result: failedVoiceMerge(
				allowed
					? "Voice call could not be verified."
					: "Too many invalid voice call attempts. Please try again later.",
			),
		};
	}
	if (loaded.kind === "oversized") {
		return {
			result: failedVoiceMerge("Voice transcript is too large to merge."),
		};
	}
	if (loaded.kind === "empty") {
		return {
			result: loaded.final ? { status: "empty" } : { status: "pending" },
		};
	}

	const chunks = chunkTranscript(loaded.entries);
	const { chunkHashes, transcriptHash } =
		await transcriptSnapshotHashes(chunks);
	const language = detectLanguage(
		loaded.entries
			.filter((entry) => entry.role === "user")
			.map((entry) => entry.text)
			.join(" ") || loaded.entries.map((entry) => entry.text).join(" "),
	).language;

	return {
		prepared: {
			chunks,
			chunkHashes,
			transcriptHash,
			language,
		},
	};
};
