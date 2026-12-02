import type { MessageDoc } from "@convex-dev/agent";
import { components, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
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
	page?: string;
	url?: string;
};

const MAX_CITATIONS = 5;
const MAX_SNIPPET_CHARS = 240;
const PROVIDER_KEY = "askly";

type RagEntry = {
	text: string;
	title?: string;
	key?: string;
	metadata?: Record<string, unknown>;
};

const asText = (value: unknown): string | undefined =>
	typeof value === "string" && value.trim().length > 0
		? value.trim()
		: typeof value === "number"
			? String(value)
			: undefined;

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
		const url = asText(metadata.sourceUrl);
		return {
			id: String(index + 1),
			title,
			snippet: normalizeSnippet(entry.text),
			...(page ? { page } : {}),
			...(url ? { url } : {}),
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

	if (!strictRefusal) {
		await attachGeneratedCitations(ctx, output._id, savedMessages);
	}
};

const attachGeneratedCitations = async (
	ctx: ActionCtx,
	messageId: string,
	savedMessages: MessageDoc[],
) => {
	const citations = extractCitationsFromMessages(savedMessages);
	if (citations.length === 0) return;
	await attachCitations(ctx, messageId, citations);
};

const attachCitations = async (
	ctx: ActionCtx,
	messageId: string,
	citations: AnswerCitation[],
) => {
	const [saved] = await ctx.runQuery(
		components.agent.messages.getMessagesByIds,
		{ messageIds: [messageId] },
	);
	if (!saved?.message || saved.message.role !== "assistant") return;

	const original = saved.message.content;
	const content =
		typeof original === "string"
			? [{ type: "text", text: original }]
			: original;
	const sourceParts = citations.map((citation) => {
		const metadata = {
			[PROVIDER_KEY]: {
				snippet: citation.snippet,
				...(citation.page ? { page: citation.page } : {}),
			},
		};
		return citation.url
			? {
					type: "source",
					sourceType: "url",
					id: citation.id,
					title: citation.title,
					url: citation.url,
					providerMetadata: metadata,
				}
			: {
					type: "source",
					sourceType: "document",
					id: citation.id,
					title: citation.title,
					mediaType: "text/plain",
					providerMetadata: metadata,
				};
	});

	await ctx.runMutation(components.agent.messages.updateMessage, {
		messageId,
		patch: {
			message: {
				role: "assistant",
				content: [...content, ...sourceParts],
			} as never,
		},
	});
};
