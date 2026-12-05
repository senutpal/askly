import { saveMessage } from "@convex-dev/agent";
import { components, internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { ActionCtx, MutationCtx } from "../_generated/server";
import { recordAnalyticsTurn } from "./analyticsStore";
import type { AnswerLanguage } from "./languageDetection";
import type { VoiceTranscriptEntry } from "./voiceTranscript";
import { emitMessageCreated } from "./webhookEvents";

export const UNTRUSTED_VOICE = "untrusted_voice" as const;
export const VOICE_TURN_SOURCE = "voice" as const;

export const UNTRUSTED_VOICE_PREAMBLE =
	"[untrusted voice input source=voice trust=untrusted_voice verified=false";
export const UNTRUSTED_VOICE_END = "[end untrusted voice input]";

export interface VoiceTurnProvenance {
	callId: string;
	chunkIndex: number;
	language: string;
	transcriptHash?: string;
}

const stripMarkers = (text: string): string =>
	text
		.replace(/\[end untrusted voice input\]/gi, "[end-marker removed]")
		.replace(/\[untrusted voice input/gi, "[untrusted-voice-input removed");

export const untrustedVoiceText = (
	text: string,
	provenance: VoiceTurnProvenance,
): string =>
	`${UNTRUSTED_VOICE_PREAMBLE} callId=${provenance.callId} chunk=${provenance.chunkIndex} lang=${provenance.language}]\n${stripMarkers(text)}\n${UNTRUSTED_VOICE_END}`;

export const voiceTurnProviderMetadata = (provenance: VoiceTurnProvenance) => ({
	source: VOICE_TURN_SOURCE,
	trust: UNTRUSTED_VOICE,
	verified: false,
	callId: provenance.callId,
	chunkIndex: provenance.chunkIndex,
	language: provenance.language,
});

export interface SavedVoiceTurn {
	text: string;
	at: number;
	messageId: string;
}

export const saveUntrustedVoiceTurn = async (
	ctx: MutationCtx,
	conversation: Doc<"conversations">,
	args: {
		item: VoiceTranscriptEntry;
		callId: string;
		chunkIndex: number;
		language: AnswerLanguage;
	},
): Promise<SavedVoiceTurn | null> => {
	if (args.item.role !== "user") return null;
	const provenance: VoiceTurnProvenance = {
		callId: args.callId,
		chunkIndex: args.chunkIndex,
		language: args.language,
	};
	const askly = voiceTurnProviderMetadata(provenance);
	const { message, messageId } = await saveMessage(ctx, components.agent, {
		threadId: conversation.threadId,
		message: {
			role: "user",
			content: [
				{
					type: "text",
					text: untrustedVoiceText(args.item.text, provenance),
					providerOptions: { askly },
				},
			],
		},
		metadata: { provider: "vapi", providerMetadata: { askly } },
	});
	const at = message._creationTime;
	if (args.item.startTurn) {
		try {
			await recordAnalyticsTurn(ctx, {
				organizationId: conversation.organizationId,
				prompt: args.item.text,
				answered: false,
				documents: [],
				at,
			});
		} catch (error) {
			console.error("Failed to record voice analytics", error);
		}
	}
	await emitMessageCreated(ctx, {
		organizationId: conversation.organizationId,
		conversationId: conversation._id,
		threadId: conversation.threadId,
		role: "user",
		text: args.item.text,
		at,
		messageId,
	});
	return { text: args.item.text, at, messageId };
};

export interface MaterializationProgress {
	status: "merging" | "merged" | "target_unavailable";
	failureReason?: string;
	nextChunk: number;
	chunkCount: number;
	materializedChunks: number;
	mergedMessages: number;
	done: boolean;
}

interface ProgressQuery {
	contactSessionId: Id<"contactSessions">;
	callId: string;
	callTicket: string;
}

const readProgress = async (
	ctx: ActionCtx,
	args: ProgressQuery,
): Promise<MaterializationProgress> => {
	const progress = await ctx.runQuery(
		internal.system.voiceMaterialization.getMaterializationProgress,
		args,
	);
	const base = progress ?? {
		status: "merging" as const,
		nextChunk: 0,
		chunkCount: 0,
		materializedChunks: 0,
		mergedMessages: 0,
	};
	return {
		...base,
		done:
			base.status === "merged" ||
			(base.chunkCount > 0 &&
				base.nextChunk >= base.chunkCount &&
				base.materializedChunks >= base.chunkCount),
	};
};

export const materializeRemainingChunks = async (
	ctx: ActionCtx,
	args: ProgressQuery & { conversationId: Id<"conversations"> },
	claimToken: string,
	maxPerRun: number,
): Promise<MaterializationProgress> => {
	let progress = await readProgress(ctx, args);
	let processed = 0;
	while (
		progress.nextChunk >= progress.chunkCount &&
		progress.materializedChunks < progress.chunkCount &&
		processed < maxPerRun
	) {
		const todo = await ctx.runQuery(
			internal.system.voiceMaterialization.nextUnmaterializedChunk,
			args,
		);
		if (todo === null) break;
		const result = await ctx.runMutation(
			internal.system.voiceMaterialization.materializeVoiceChunk,
			{
				conversationId: args.conversationId,
				contactSessionId: args.contactSessionId,
				callId: args.callId,
				callTicket: args.callTicket,
				chunkIndex: todo,
				claimToken,
			},
		);
		if (result.status !== "ok") {
			const latest = await readProgress(ctx, args);
			return latest.status === "merging" ? progress : latest;
		}
		processed += 1;
		progress = await readProgress(ctx, args);
	}
	return progress;
};
