import type { MessageDoc } from "@convex-dev/agent";
import { vMessageDoc } from "@convex-dev/agent/validators";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery } from "../_generated/server";
import { classifyIntent } from "../lib/analytics";
import { extractCitationsFromMessages } from "../lib/answerCitations";
import { uniqueDoc } from "../lib/uniqueDoc";
import {
	sanitizeUntrustedVoiceText,
	UNTRUSTED_VOICE_HANDOFF_HEADER,
} from "../lib/untrustedVoiceContext";
import { emitWebhookEvent } from "../lib/webhookEvents";
import { supportAgent } from "./ai/agents/supportAgent";

const PAGE_SIZE = 100;
const MAX_TRANSCRIPT_CHARS = 900_000;

export const listThreadMessages = internalQuery({
	args: { threadId: v.string() },
	returns: v.array(vMessageDoc),
	handler: async (ctx, args) => {
		const messages: MessageDoc[] = [];
		let cursor: string | null = null;
		while (true) {
			const result = await supportAgent.listMessages(ctx, {
				threadId: args.threadId,
				paginationOpts: { numItems: PAGE_SIZE, cursor },
			});
			messages.push(...result.page);
			if (result.isDone) break;
			cursor = result.continueCursor;
		}
		return messages.reverse();
	},
});

const extractText = (content: unknown): string => {
	if (typeof content === "string") return content;
	if (Array.isArray(content)) {
		return content
			.map((part) => {
				if (part && typeof part === "object" && "text" in part) {
					const text = (part as { text?: unknown }).text;
					return typeof text === "string" ? text : "";
				}
				return "";
			})
			.join("");
	}
	return "";
};

const buildDraftReply = (
	intentLabel: string,
	citations: ReturnType<typeof extractCitationsFromMessages>,
): string => {
	const lines: string[] = [
		"Hello! Thanks for reaching out. I've reviewed your conversation and our documentation.",
	];
	if (intentLabel && intentLabel !== "General questions") {
		lines.push(`This looks related to ${intentLabel.toLowerCase()}.`);
	}
	if (citations.length > 0) {
		lines.push("");
		lines.push("Relevant sources:");
		for (const citation of citations) {
			lines.push(
				`- ${citation.title}${citation.page ? ` (p. ${citation.page})` : ""}: ${citation.snippet}`,
			);
		}
	}
	lines.push("");
	lines.push(
		"I'll follow up with you shortly. Let me know if you need anything else.",
	);
	return lines.join("\n");
};

export const generate = internalMutation({
	args: {
		threadId: v.string(),
		force: v.optional(v.boolean()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		try {
			const conversation = await uniqueDoc(
				ctx.db
					.query("conversations")
					.withIndex("by_thread_id", (q) => q.eq("threadId", args.threadId)),
			);
			if (!conversation) return null;

			const messages = await ctx.runQuery(
				internal.system.handoffPackets.listThreadMessages,
				{ threadId: args.threadId },
			);

			const lines = messages.map((message) => {
				const role = message.message?.role ?? "assistant";
				const agentName = message.agentName;
				const text = message.text ?? extractText(message.message?.content);
				const stamp = new Date(message._creationTime).toISOString();
				const author = agentName ? ` (${agentName})` : "";
				return `[${role}${author}] ${stamp}\n${text}`;
			});
			let transcript = lines.join("\n\n");

			const voiceRecords = await ctx.runQuery(
				internal.system.voice.getVoiceTranscripts,
				{ threadId: args.threadId },
			);
			if (voiceRecords.length > 0) {
				const voiceSections = voiceRecords.map((record) => {
					const header = `[untrusted voice record call=${record.callId} lang=${record.language} hash=${record.transcriptHash}]`;
					const body = record.entries
						.map(
							(entry) =>
								`${entry.role}: ${sanitizeUntrustedVoiceText(entry.text)}`,
						)
						.join("\n");
					return `${header}\n${body}`;
				});
				transcript += `\n\n${UNTRUSTED_VOICE_HANDOFF_HEADER}\n${voiceSections.join("\n\n")}`;
			}

			if (transcript.length > MAX_TRANSCRIPT_CHARS) {
				const marker = "[...earlier messages omitted]\n\n";
				const tailLength = MAX_TRANSCRIPT_CHARS - marker.length;
				transcript = marker + transcript.slice(transcript.length - tailLength);
			}

			const citations = extractCitationsFromMessages(messages);
			const uniqueCitations: typeof citations = [];
			const seen = new Set<string>();
			for (const citation of citations) {
				const key = `${citation.title}|${citation.snippet}|${citation.page ?? ""}|${citation.url ?? ""}`;
				if (seen.has(key)) continue;
				seen.add(key);
				uniqueCitations.push(citation);
			}

			const userText = messages
				.filter((message) => (message.message?.role ?? "") === "user")
				.map((message) => message.text ?? extractText(message.message?.content))
				.join(" ");
			const intent = classifyIntent(
				userText || conversation.lastMessage?.text || "",
			);

			const generatedDraft = buildDraftReply(intent.label, uniqueCitations);

			const existing = await uniqueDoc(
				ctx.db
					.query("handoffPackets")
					.withIndex("by_conversation_id", (q) =>
						q.eq("conversationId", conversation._id),
					),
			);
			const now = Date.now();
			const force = args.force === true;
			if (existing) {
				const preserveDraft = !force && existing.draftEdited === true;
				await ctx.db.patch(existing._id, {
					transcript,
					intentKey: intent.key,
					intentLabel: intent.label,
					citations: uniqueCitations,
					draftReply: preserveDraft ? existing.draftReply : generatedDraft,
					draftEdited: force ? false : existing.draftEdited,
					updatedAt: now,
				});
			} else {
				await ctx.db.insert("handoffPackets", {
					organizationId: conversation.organizationId,
					conversationId: conversation._id,
					threadId: args.threadId,
					transcript,
					intentKey: intent.key,
					intentLabel: intent.label,
					citations: uniqueCitations,
					draftReply: generatedDraft,
					draftEdited: false,
					createdAt: now,
					updatedAt: now,
				});
				await emitWebhookEvent(ctx, {
					organizationId: conversation.organizationId,
					type: "handoff.created",
					data: {
						organizationId: conversation.organizationId,
						conversationId: conversation._id,
						threadId: args.threadId,
						intentKey: intent.key,
						intentLabel: intent.label,
						citations: uniqueCitations,
						draftReply: generatedDraft,
						createdAt: now,
					},
				});
			}

			return null;
		} catch {
			return null;
		}
	},
});
