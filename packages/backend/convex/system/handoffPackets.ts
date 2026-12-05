import type { MessageDoc } from "@convex-dev/agent";
import { vMessageDoc } from "@convex-dev/agent/validators";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery } from "../_generated/server";
import { classifyIntent } from "../lib/analytics";
import { extractCitationsFromMessages } from "../lib/answerCitations";
import { uniqueDoc } from "../lib/uniqueDoc";
import {
	MAX_VOICE_HANDOFF_BYTES,
	truncateUtf8Tail,
	untrustedVoiceHandoffSection,
	utf8Size,
} from "../lib/untrustedVoiceContext";
import { emitWebhookEvent } from "../lib/webhookEvents";
import { supportAgent } from "./ai/agents/supportAgent";

const PAGE_SIZE = 100;
const MAX_HISTORY_PAGES = 8;
const MAX_TRANSCRIPT_BYTES = 700_000;

export const listThreadMessages = internalQuery({
	args: { threadId: v.string(), maxBytes: v.optional(v.number()) },
	returns: v.object({
		messages: v.array(vMessageDoc),
		truncated: v.boolean(),
	}),
	handler: async (ctx, args) => {
		const messages: MessageDoc[] = [];
		let cursor: string | null = null;
		let accumulated = 0;
		let pages = 0;
		let pageCapped = false;
		let done = false;
		const budget = args.maxBytes ?? MAX_TRANSCRIPT_BYTES;
		while (accumulated < budget && pages < MAX_HISTORY_PAGES) {
			const result = await supportAgent.listMessages(ctx, {
				threadId: args.threadId,
				paginationOpts: { numItems: PAGE_SIZE, cursor },
			});
			pages += 1;
			messages.push(...result.page);
			for (const message of result.page) {
				accumulated += utf8Size(
					message.text ?? extractText(message.message?.content),
				);
			}
			if (result.isDone) {
				done = true;
				break;
			}
			cursor = result.continueCursor;
			if (pages >= MAX_HISTORY_PAGES) {
				pageCapped = true;
			}
		}
		return {
			messages: messages.reverse(),
			truncated: !done && (pageCapped || accumulated >= budget),
		};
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
		const conversation = await uniqueDoc(
			ctx.db
				.query("conversations")
				.withIndex("by_thread_id", (q) => q.eq("threadId", args.threadId)),
		);
		if (!conversation) return null;

		const { messages, truncated } = await ctx.runQuery(
			internal.system.handoffPackets.listThreadMessages,
			{ threadId: args.threadId, maxBytes: MAX_TRANSCRIPT_BYTES },
		);

		const lines = messages.map((message) => {
			const role = message.message?.role ?? "assistant";
			const agentName = message.agentName;
			const text = message.text ?? extractText(message.message?.content);
			const stamp = new Date(message._creationTime).toISOString();
			const author = agentName ? ` (${agentName})` : "";
			return `[${role}${author}] ${stamp}\n${text}`;
		});
		const voiceSection = await untrustedVoiceHandoffSection(
			ctx,
			args.threadId,
			MAX_VOICE_HANDOFF_BYTES,
		);
		const voiceBytes = voiceSection ? voiceSection.bytes + 2 : 0;
		const messageBudget = MAX_TRANSCRIPT_BYTES - voiceBytes;
		let transcript = lines.join("\n\n");
		if (utf8Size(transcript) > messageBudget) {
			transcript = truncateUtf8Tail(
				transcript,
				messageBudget,
				"[...earlier messages omitted]\n\n",
			);
		} else if (truncated) {
			transcript = `[...earlier messages omitted]\n\n${transcript}`;
		}
		if (voiceSection) {
			transcript += `\n\n${voiceSection.text}`;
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
	},
});
