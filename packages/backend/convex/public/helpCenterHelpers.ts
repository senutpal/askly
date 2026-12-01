import type { Entry, EntryId } from "@convex-dev/rag";
import { internal } from "../_generated/api";
import type { QueryCtx } from "../_generated/server";
import {
	HELP_CENTER_CHUNK_BATCH,
	HELP_CENTER_MAX_CHARACTERS,
	HELP_CENTER_MAX_CHUNKS,
	type HelpCenterDocumentSummary,
} from "../lib/helpCenterValidators";
import { isPublicKnowledge } from "../lib/knowledgeVisibility";
import {
	type EntryMetadata,
	isEntryMetadata,
	resolveFileNamespace,
} from "../private/filesHelpers";
import { resolveAiSettings } from "../system/ai/settings";

export const resolveHelpCenterSource = async (
	ctx: QueryCtx,
	organizationId: string,
) => {
	const settings = resolveAiSettings(
		await ctx.runQuery(internal.system.ai.settings.getForOrganization, {
			organizationId,
		}),
	);

	return resolveFileNamespace(ctx, organizationId, settings.embedding);
};

export const hasOrganizationRecord = async (
	ctx: QueryCtx,
	organizationId: string,
): Promise<boolean> => {
	const [widgetSettings, aiSettings] = await Promise.all([
		ctx.db
			.query("widgetSettings")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", organizationId),
			)
			.first(),
		ctx.db
			.query("aiSettings")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", organizationId),
			)
			.first(),
	]);

	return Boolean(widgetSettings || aiSettings);
};

export const publicEntryMetadata = (entry: Entry): EntryMetadata | null => {
	if (entry.status !== "ready" || !isEntryMetadata(entry.metadata)) {
		return null;
	}

	if (!isPublicKnowledge(entry.metadata)) {
		return null;
	}

	return entry.metadata;
};

export const toDocumentSummary = (
	entry: Entry,
	metadata: EntryMetadata,
): HelpCenterDocumentSummary => ({
	id: entry.entryId,
	title:
		entry.title?.trim() ||
		metadata.filename.trim() ||
		entry.key ||
		"Untitled document",
	category: metadata.category,
	revisedAt: metadata.revisedAt ?? null,
});

export const readPublicDocumentContent = async (
	ctx: QueryCtx,
	source: NonNullable<Awaited<ReturnType<typeof resolveHelpCenterSource>>>,
	entryId: EntryId,
): Promise<{ content: string; truncated: boolean }> => {
	const parts: string[] = [];
	let cursor: string | null = null;
	let characters = 0;
	let truncated = false;

	while (parts.length < HELP_CENTER_MAX_CHUNKS) {
		const result = await source.rag.listChunks(ctx, {
			entryId,
			order: "asc",
			paginationOpts: {
				numItems: Math.min(
					HELP_CENTER_CHUNK_BATCH,
					HELP_CENTER_MAX_CHUNKS - parts.length,
				),
				cursor,
			},
		});

		for (const chunk of result.page) {
			if (chunk.state !== "ready") {
				continue;
			}

			const text = chunk.text.trim();
			if (!text) {
				continue;
			}

			const remaining = HELP_CENTER_MAX_CHARACTERS - characters;
			if (remaining <= 0) {
				truncated = true;
				break;
			}

			if (text.length > remaining) {
				parts.push(text.slice(0, remaining));
				characters += remaining;
				truncated = true;
				break;
			}

			parts.push(text);
			characters += text.length;

			if (parts.length >= HELP_CENTER_MAX_CHUNKS) {
				truncated = !result.isDone;
				break;
			}
		}

		if (truncated || result.isDone) {
			break;
		}

		const nextCursor = result.continueCursor;
		if (!nextCursor || nextCursor === cursor) {
			truncated = true;
			break;
		}

		cursor = nextCursor;
	}

	return { content: parts.join("\n\n"), truncated };
};
