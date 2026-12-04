import { saveMessage } from "@convex-dev/agent";
import { components, internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { recordAnalyticsTurn } from "./analyticsStore";
import type { AnswerLanguage } from "./languageDetection";
import type { VoiceTranscriptEntry } from "./voiceTranscript";
import { emitMessageCreated } from "./webhookEvents";

export const UNTRUSTED_VOICE = "untrusted_voice" as const;

export const materializeVoiceTranscript = async (
	ctx: MutationCtx,
	args: {
		conversation: Doc<"conversations">;
		mergeId: Id<"voiceMerges">;
		callId: string;
		language: AnswerLanguage;
		transcriptHash: string;
	},
): Promise<number> => {
	const { conversation } = args;
	const chunks = await ctx.db
		.query("voiceMergeChunks")
		.withIndex("by_merge_id_and_chunk_index", (q) =>
			q.eq("mergeId", args.mergeId),
		)
		.order("asc")
		.collect();

	const allEntries: VoiceTranscriptEntry[] = [];
	for (const chunk of chunks) {
		for (const entry of chunk.entries) {
			allEntries.push(entry);
		}
	}

	let lastSaved: { text: string; role: "user"; at: number } | null = null;
	let merged = 0;
	const now = Date.now();

	for (const chunk of chunks) {
		for (const item of chunk.entries) {
			if (item.role !== "user") continue;
			const { message, messageId } = await saveMessage(ctx, components.agent, {
				threadId: conversation.threadId,
				message: { role: "user", content: item.text },
				metadata: {
					provider: "vapi",
					providerMetadata: {
						askly: {
							source: "voice",
							trust: UNTRUSTED_VOICE,
							verified: false,
							callId: args.callId,
							chunkIndex: chunk.chunkIndex,
							language: args.language,
						},
					},
				},
			});
			merged += 1;
			lastSaved = { text: item.text, role: "user", at: message._creationTime };
			if (item.startTurn) {
				try {
					await recordAnalyticsTurn(ctx, {
						organizationId: conversation.organizationId,
						prompt: item.text,
						answered: false,
						documents: [],
						at: message._creationTime,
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
				text: item.text,
				at: message._creationTime,
				messageId,
			});
		}
	}

	await ctx.db.insert("voiceTranscripts", {
		conversationId: conversation._id,
		threadId: conversation.threadId,
		organizationId: conversation.organizationId,
		contactSessionId: conversation.contactSessionId,
		callId: args.callId,
		mergeId: args.mergeId,
		language: args.language,
		transcriptHash: args.transcriptHash,
		entries: allEntries,
		trust: UNTRUSTED_VOICE,
		source: "voice",
		createdAt: now,
	});

	if (lastSaved) {
		await ctx.runMutation(internal.system.conversations.updateLastMessage, {
			conversationId: conversation._id,
			...lastSaved,
		});
	}

	return merged;
};
