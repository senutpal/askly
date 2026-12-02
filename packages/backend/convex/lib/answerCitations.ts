import type { MessageDoc } from "@convex-dev/agent";
import { components, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { supportAgent } from "../system/ai/agents/supportAgent";
import {
	collectPriorAnswers,
	type PriorAnswerMessage,
} from "./answerConflicts";
import { applyAnswerConsistency } from "./answerConsistencyApply";
import { buildRagContext } from "./ragSafety";
import {
	isStrictRefusalToolResult,
	STRICT_REFUSAL_MESSAGE,
} from "./strictGrounding";
import { toLastMessage } from "./validatorsPagination";

export type AnswerCitation = {
	id: string;
	title: string;
	snippet: string;
	chunk?: string;
	score?: number;
	confidence?: number | null;
	page?: string;
	url?: string;
	sourceEntryId?: string;
	sourceContentHash?: string;
	sourceLastVerified?: number;
};

const MAX_CITATIONS = 5;
const MAX_SNIPPET_CHARS = 240;

type RagEntry = {
	text: string;
	title?: string;
	key?: string;
	metadata?: Record<string, unknown>;
	contentHash?: string;
	entryId?: string;
	score?: number;
};

const asText = (value: unknown): string | undefined =>
	typeof value === "string" && value.trim().length > 0
		? value.trim()
		: typeof value === "number"
			? String(value)
			: undefined;

const asNumber = (value: unknown): number | undefined =>
	typeof value === "number" && Number.isFinite(value) ? value : undefined;

const normalizeSnippet = (text: string) =>
	text.replace(/\s+/g, " ").trim().slice(0, MAX_SNIPPET_CHARS);

export const buildAnswerContext = (entries: RagEntry[]) => {
	const selected = entries.slice(0, MAX_CITATIONS);
	const citations: AnswerCitation[] = selected.map((entry, index) => {
		const metadata = entry.metadata ?? {};
		const title =
			asText(entry.title) ??
			asText(metadata.filename) ??
			entry.key ??
			"Official document";
		const page = asText(metadata.page) ?? asText(metadata.pageNumber);
		const url = asText(metadata.sourceUrl) ?? asText(metadata.url);
		const sourceContentHash = asText(entry.contentHash);
		const sourceEntryId = asText(entry.entryId);
		const sourceLastVerified = asNumber(metadata.revisedAt);
		const score = asNumber(entry.score);
		const chunk = entry.text;
		return {
			id: String(index + 1),
			title,
			snippet: normalizeSnippet(entry.text),
			chunk,
			...(score !== undefined ? { score } : {}),
			confidence: score ?? null,
			...(page ? { page } : {}),
			...(url ? { url } : {}),
			...(sourceContentHash ? { sourceContentHash } : {}),
			...(sourceEntryId ? { sourceEntryId } : {}),
			...(sourceLastVerified !== undefined ? { sourceLastVerified } : {}),
		};
	});

	const titles = citations.map(
		(citation) =>
			`[${citation.id}] ${citation.title}${citation.page ? `, p. ${citation.page}` : ""}`,
	);
	const { contextText } = buildRagContext(
		titles,
		entries.map((entry) => entry.text).join("\n\n---\n\n"),
	);

	return { contextText, citations };
};

const isCitation = (value: unknown): value is AnswerCitation => {
	if (!value || typeof value !== "object") return false;
	const item = value as Record<string, unknown>;
	return (
		typeof item.id === "string" &&
		typeof item.title === "string" &&
		typeof item.snippet === "string"
	);
};

export const parseCitations = (value: unknown): AnswerCitation[] => {
	if (!Array.isArray(value)) return [];
	return value.filter(isCitation).slice(0, MAX_CITATIONS);
};

const parseToolResult = (value: string): { citations?: unknown } | null => {
	try {
		return JSON.parse(value) as { citations?: unknown };
	} catch {
		return null;
	}
};

const searchToolResultValue = (part: unknown): unknown => {
	if (!part || typeof part !== "object") return undefined;
	const candidate = part as {
		type?: string;
		toolName?: string;
		output?: unknown;
	};
	if (candidate.type !== "tool-result" || candidate.toolName !== "searchTool") {
		return undefined;
	}
	const output = candidate.output;
	return output && typeof output === "object" && "value" in output
		? (output as { value?: unknown }).value
		: undefined;
};

const lastSearchToolResult = (messages: MessageDoc[]) => {
	for (let index = messages.length - 1; index >= 0; index -= 1) {
		const content = messages[index]?.message?.content;
		if (!Array.isArray(content)) continue;
		for (let partIndex = content.length - 1; partIndex >= 0; partIndex -= 1) {
			const value = searchToolResultValue(content[partIndex]);
			if (value !== undefined) return value;
		}
	}
	return undefined;
};

export const extractCitationsFromMessages = (
	messages: MessageDoc[],
): AnswerCitation[] => {
	for (let index = messages.length - 1; index >= 0; index -= 1) {
		const content = messages[index]?.message?.content;
		if (!Array.isArray(content)) continue;
		for (const part of content) {
			if (part.type !== "tool-result" || part.toolName !== "searchTool") {
				continue;
			}
			const output = part.output;
			const serialized =
				output && typeof output === "object" && "value" in output
					? output.value
					: undefined;
			if (typeof serialized !== "string") continue;
			const parsed = parseToolResult(serialized);
			if (!parsed) continue;
			const citations = parseCitations(parsed.citations);
			if (citations.length > 0) return citations;
		}
	}
	return [];
};

const PRIOR_ANSWERS_PAGE_SIZE = 512;

const loadThreadMessages = async (
	ctx: ActionCtx,
	threadId: string,
	excludeId: string,
	savedMessages: MessageDoc[],
): Promise<MessageDoc[]> => {
	let history: MessageDoc[] = [];
	try {
		const page = await supportAgent.listMessages(ctx, {
			threadId,
			paginationOpts: { numItems: PRIOR_ANSWERS_PAGE_SIZE, cursor: null },
			statuses: ["success", "pending"],
		});
		history = page.page ?? [];
	} catch {
		history = [];
	}

	const byId = new Map<string, MessageDoc>();
	for (const message of [...history, ...savedMessages]) {
		if (message._id === excludeId) continue;
		byId.set(message._id, message);
	}
	return [...byId.values()];
};

const messageText = (message: MessageDoc): string =>
	(message.text ?? "").trim();

const toPriorAnswerMessages = (messages: MessageDoc[]): PriorAnswerMessage[] =>
	messages.map((message) => ({
		id: message._id,
		role: message.message?.role ?? "unknown",
		text: messageText(message),
		order: message.order,
	}));

const lastUserOrder = (messages: MessageDoc[], excludeId: string): number => {
	const ordered = [...messages].sort((a, b) => a.order - b.order);
	for (let index = ordered.length - 1; index >= 0; index -= 1) {
		const message = ordered[index];
		if (!message || message._id === excludeId) continue;
		if (message.message?.role === "user") return message.order;
	}
	return Number.NEGATIVE_INFINITY;
};

const lastUserQuestion = (
	messages: MessageDoc[],
	excludeId: string,
): string => {
	const ordered = [...messages].sort((a, b) => a.order - b.order);
	for (let index = ordered.length - 1; index >= 0; index -= 1) {
		const message = ordered[index];
		if (!message || message._id === excludeId) continue;
		if (message.message?.role === "user" && messageText(message).length > 0) {
			return messageText(message);
		}
	}
	return "";
};

export const finalizeGroundedAnswer = async (
	ctx: ActionCtx,
	conversationId: Id<"conversations">,
	output: MessageDoc,
	savedMessages: MessageDoc[],
) => {
	const strictRefusal = isStrictRefusalToolResult(
		lastSearchToolResult(savedMessages),
	);

	if (strictRefusal) {
		output.text = STRICT_REFUSAL_MESSAGE;
		await ctx.runMutation(components.agent.messages.updateMessage, {
			messageId: output._id,
			patch: {
				message: { role: "assistant", content: STRICT_REFUSAL_MESSAGE },
			},
		});
	}

	await ctx.runMutation(internal.system.conversations.updateLastMessage, {
		conversationId,
		...toLastMessage(output),
	});

	const citations = strictRefusal
		? []
		: extractCitationsFromMessages(savedMessages);

	const conversation = await ctx.runQuery(
		internal.system.conversations.getByThreadId,
		{ threadId: output.threadId },
	);

	const threadMessages = await loadThreadMessages(
		ctx,
		output.threadId,
		output._id,
		savedMessages,
	);
	const currentPromptOrder = lastUserOrder(threadMessages, output._id);
	const priorAnswers = collectPriorAnswers(
		toPriorAnswerMessages(
			threadMessages.filter((message) => message.order < currentPromptOrder),
		),
		output._id,
	);
	await applyAnswerConsistency(ctx, {
		messageId: output._id,
		organizationId: conversation?.organizationId ?? "",
		question: lastUserQuestion(threadMessages, output._id),
		priorAnswers,
		citations,
		lastVerified: Date.now(),
	});
};
