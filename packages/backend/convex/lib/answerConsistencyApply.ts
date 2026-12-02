import { v } from "convex/values";
import { components, internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import type { AnswerCitation } from "./answerCitations";
import type { PriorAnswer } from "./answerConflicts";
import {
	ANSWER_CONSISTENCY_PROVIDER_KEY,
	buildAnswerConsistency,
	type ConsistencyCitation,
} from "./answerConsistency";
import {
	isSourceLinkCheckable,
	type SourceLinkHealth,
} from "./sourceLinkHealth";

const PROVIDER_KEY = "askly";
const SOURCE_LINK_REFRESH_TTL_MS = 3_600_000;

type ContentPart = Record<string, unknown> & { type: string };
type EnrichedCitation = ConsistencyCitation & { linkLastCheckedAt?: number };

const asTextPart = (part: ContentPart): boolean => part.type === "text";

const partsToText = (content: unknown): string => {
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return "";
	return content
		.filter(
			(part): part is ContentPart =>
				!!part &&
				typeof part === "object" &&
				(part as ContentPart).type === "text" &&
				typeof (part as { text?: unknown }).text === "string",
		)
		.map((part) => (part as unknown as { text: string }).text)
		.join("");
};

const asNumber = (value: unknown): number | undefined =>
	typeof value === "number" && Number.isFinite(value) ? value : undefined;

const enrichCitation = async (
	ctx: ActionCtx,
	organizationId: string,
	citation: AnswerCitation,
): Promise<EnrichedCitation> => {
	if (!citation.url || !isSourceLinkCheckable(citation.url)) {
		return {
			...citation,
			sourceLinkHealth: citation.url ? "unknown" : "no-link",
		};
	}

	const existing =
		organizationId.length > 0
			? await ctx.runQuery(internal.system.sourceLinkHealth.getForUrl, {
					organizationId,
					url: citation.url,
				})
			: null;

	const sourceLinkHealth: SourceLinkHealth = existing?.status ?? "unknown";
	const linkLastCheckedAt = asNumber(existing?.lastCheckedAt);

	return {
		...citation,
		sourceLinkHealth,
		...(linkLastCheckedAt !== undefined ? { linkLastCheckedAt } : {}),
	};
};

const urlsNeedingCheck = (
	enriched: EnrichedCitation[],
	now: number,
): string[] => {
	const urls = new Set<string>();
	for (const citation of enriched) {
		if (!citation.url || !isSourceLinkCheckable(citation.url)) continue;
		const checkedAt = citation.linkLastCheckedAt;
		if (
			checkedAt !== undefined &&
			now - checkedAt < SOURCE_LINK_REFRESH_TTL_MS
		) {
			continue;
		}
		urls.add(citation.url);
	}
	return [...urls];
};

const citationMetadata = (citation: ConsistencyCitation) => ({
	snippet: citation.snippet,
	...(citation.chunk ? { chunk: citation.chunk } : {}),
	...(citation.score !== undefined ? { score: citation.score } : {}),
	confidence: citation.confidence ?? null,
	...(citation.page ? { page: citation.page } : {}),
	...(citation.sourceContentHash
		? { sourceContentHash: citation.sourceContentHash }
		: {}),
	...(citation.sourceEntryId ? { sourceEntryId: citation.sourceEntryId } : {}),
	...(citation.sourceLastVerified !== undefined
		? { sourceLastVerified: citation.sourceLastVerified }
		: {}),
	sourceLinkHealth:
		citation.sourceLinkHealth ?? (citation.url ? "unknown" : "no-link"),
});

const sourcePart = (citation: ConsistencyCitation): ContentPart => {
	const metadata = { [PROVIDER_KEY]: citationMetadata(citation) };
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
};

export const applyAnswerConsistency = async (
	ctx: ActionCtx,
	args: {
		messageId: string;
		organizationId: string;
		question: string;
		priorAnswers: PriorAnswer[];
		citations: AnswerCitation[];
		lastVerified: number;
	},
) => {
	const [saved] = await ctx.runQuery(
		components.agent.messages.getMessagesByIds,
		{ messageIds: [args.messageId] },
	);
	if (!saved?.message || saved.message.role !== "assistant") return;

	const organizationId = args.organizationId;
	const reload = () =>
		Promise.all(
			args.citations.map((citation) =>
				enrichCitation(ctx, organizationId, citation),
			),
		);

	let enriched = await reload();

	if (organizationId.length > 0) {
		const urls = urlsNeedingCheck(enriched, Date.now());
		if (urls.length > 0) {
			await Promise.all(
				urls.map((url) =>
					ctx.runAction(internal.system.sourceLinkHealth.checkSourceLink, {
						organizationId,
						url,
					}),
				),
			);
			enriched = await reload();
		}
	}

	const original = saved.message.content;
	const rawParts: ContentPart[] =
		typeof original === "string"
			? [{ type: "text", text: original }]
			: (original as ContentPart[]);
	const baseParts = rawParts.filter((part) => part.type !== "source");
	const text = partsToText(original);

	const consistency = await buildAnswerConsistency({
		text,
		citations: enriched,
		question: args.question,
		priorAnswers: args.priorAnswers,
		lastVerified: args.lastVerified,
	});

	const asklyMetadata = {
		[ANSWER_CONSISTENCY_PROVIDER_KEY]: { ...consistency },
	};

	let annotated = false;
	const content = baseParts.map((part) => {
		if (!annotated && asTextPart(part)) {
			annotated = true;
			const existingMeta =
				(part.providerMetadata as Record<string, unknown> | undefined) ?? {};
			const existingAskly =
				(existingMeta[PROVIDER_KEY] as Record<string, unknown> | undefined) ??
				{};
			return {
				...part,
				providerMetadata: {
					...existingMeta,
					[PROVIDER_KEY]: { ...existingAskly, ...consistency },
				},
			};
		}
		return part;
	});

	if (!annotated) {
		content.unshift({
			type: "text",
			text: "",
			providerMetadata: asklyMetadata,
		});
	}

	const sourceParts = enriched.map(sourcePart);

	await ctx.runMutation(
		internal.lib.answerConsistencyApply.updateMessageIfContentMatches,
		{
			messageId: args.messageId,
			expectedContent: original,
			content: [...content, ...sourceParts],
		},
	);
};

export const updateMessageIfContentMatches = internalMutation({
	args: {
		messageId: v.string(),
		expectedContent: v.any(),
		content: v.any(),
	},
	returns: v.boolean(),
	handler: async (ctx, args) => {
		const [saved] = await ctx.runQuery(
			components.agent.messages.getMessagesByIds,
			{ messageIds: [args.messageId] },
		);
		if (!saved?.message || saved.message.role !== "assistant") return false;
		if (
			JSON.stringify(saved.message.content) !==
			JSON.stringify(args.expectedContent)
		) {
			return false;
		}

		await ctx.runMutation(components.agent.messages.updateMessage, {
			messageId: args.messageId,
			patch: {
				message: {
					...saved.message,
					role: "assistant",
					content: args.content,
				} as never,
			},
		});
		return true;
	},
});
