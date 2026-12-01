import type { MessageDoc } from "@convex-dev/agent";
import { vMessageDoc } from "@convex-dev/agent/validators";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery } from "../_generated/server";
import { classifyIntent } from "../lib/analytics";
import { extractCitationsFromMessages } from "../lib/answerCitations";
import { uniqueDoc } from "../lib/uniqueDoc";
import { supportAgent } from "./ai/agents/supportAgent";

const PAGE_SIZE = 100;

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
		return messages;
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
	args: { threadId: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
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
		const transcript = lines.join("\n\n");

		const citations = extractCitationsFromMessages(messages);
		const uniqueCitations: typeof citations = [];
		const seen = new Set<string>();
		for (const citation of citations) {
			const key = `${citation.title}|${citation.snippet}`;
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

		const draftReply = buildDraftReply(intent.label, uniqueCitations);

		const existing = await uniqueDoc(
			ctx.db
				.query("handoffPackets")
				.withIndex("by_conversation_id", (q) =>
					q.eq("conversationId", conversation._id),
				),
		);
		const now = Date.now();
		if (existing) {
			await ctx.db.patch(existing._id, {
				transcript,
				intentKey: intent.key,
				intentLabel: intent.label,
				citations: uniqueCitations,
				draftReply,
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
				draftReply,
				createdAt: now,
				updatedAt: now,
			});
		}

		return null;
	},
});
