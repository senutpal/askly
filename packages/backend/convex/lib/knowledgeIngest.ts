import {
	contentHashFromArrayBuffer,
	type Entry,
	type EntryId,
} from "@convex-dev/rag";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import type { EntryMetadata } from "../private/filesHelpers";
import { createOrganizationRAG } from "../system/ai/rag";
import { captureDocumentRevision, resolveRevision } from "./documentRevisions";
import type { DocumentRevisionSourceType } from "./documentRevisionValidators";
import { appError, ErrorCodes } from "./errors";
import {
	type KnowledgeVisibility,
	knowledgeVisibility,
} from "./knowledgeVisibility";
import { RATE_LIMITS } from "./rateLimit";
import {
	fileCountExceededError,
	fileTooLargeError,
	MAX_FILE_BYTES,
	MAX_FILES_PER_ORG,
} from "./uploadLimits";

export type KnowledgeConnectorKind = "pdf" | "web-crawl" | "csv" | "json";

export type KnowledgeIngestRequest = {
	organizationId: string;
	filename: string;
	key?: string;
	title?: string;
	text?: string;
	bytes?: ArrayBuffer;
	mimeType?: string;
	category?: string | null;
	isPublic?: boolean;
	sourceUrl?: string;
};

export type NormalizedKnowledgeDocument = {
	key: string;
	title: string;
	filename: string;
	text: string;
	bytes: ArrayBuffer;
	mimeType: string;
	category: string | null;
	visibility: KnowledgeVisibility;
	sourceType: DocumentRevisionSourceType;
	sourceUrl?: string;
};

export type KnowledgeIngestResult = {
	entryId: EntryId;
	created: boolean;
	key: string;
	contentHash: string;
};

export interface KnowledgeConnector {
	kind: KnowledgeConnectorKind;
	revisionSourceType: DocumentRevisionSourceType;
	normalize: (
		request: KnowledgeIngestRequest,
	) => Promise<NormalizedKnowledgeDocument> | NormalizedKnowledgeDocument;
}

export const knowledgeIngestResultValidator = v.object({
	entryId: v.string(),
	created: v.boolean(),
	key: v.string(),
	contentHash: v.string(),
});

export type PersistedRevisionInfo = {
	previousContentHash: string;
	contentHash: string;
	revisedAt: number;
	organizationId: string;
	documentKey: string;
	title: string;
	sourceType: DocumentRevisionSourceType;
	sourceUrl?: string;
};

export type KnowledgeMetadata = EntryMetadata & {
	sourceUrl?: string;
	connector: KnowledgeConnectorKind;
	revisionInfo?: PersistedRevisionInfo;
};

export function stableMetadata(value: unknown): string {
	if (typeof value !== "object" || value === null) return "{}";
	const metadata = value as Partial<KnowledgeMetadata> & {
		sourceUrl?: unknown;
		connector?: unknown;
	};
	return JSON.stringify({
		uploadedBy: metadata.uploadedBy ?? null,
		filename: metadata.filename ?? null,
		category: metadata.category ?? null,
		visibility: metadata.visibility ?? null,
		connector: metadata.connector ?? null,
		sourceUrl: metadata.sourceUrl ?? null,
	});
}

export function recoverRevision(
	existingEntry: Entry | undefined,
	contentHash: string,
): { previousContentHash: string; revisedAt: number } | null {
	if (existingEntry?.contentHash !== contentHash) return null;
	const revisionInfo = (existingEntry.metadata as KnowledgeMetadata | undefined)
		?.revisionInfo;
	if (!revisionInfo || revisionInfo.contentHash !== contentHash) return null;
	return {
		previousContentHash: revisionInfo.previousContentHash,
		revisedAt: revisionInfo.revisedAt,
	};
}

export async function ingestKnowledgeDocument(
	ctx: ActionCtx,
	connector: KnowledgeConnector,
	request: KnowledgeIngestRequest,
): Promise<KnowledgeIngestResult> {
	const normalized = await connector.normalize(request);

	if (normalized.bytes.byteLength > MAX_FILE_BYTES) {
		throw fileTooLargeError();
	}

	if (normalized.text.trim().length === 0) {
		throw appError(ErrorCodes.BAD_REQUEST, "Knowledge source has no content");
	}

	await ctx.runMutation(internal.system.rateLimit.consume, {
		key: `upload:org:${request.organizationId}`,
		...RATE_LIMITS.uploadPerOrganization,
	});

	const { rag, namespace } = await createOrganizationRAG(
		ctx,
		request.organizationId,
	);
	const namespaceDocument = await rag.getNamespace(ctx, { namespace });
	const existing = namespaceDocument
		? await rag.list(ctx, {
				namespaceId: namespaceDocument.namespaceId,
				limit: MAX_FILES_PER_ORG + 1,
			})
		: null;

	const existingEntry = existing?.page.find(
		(entry) => entry.key === normalized.key,
	);
	const isReplacement = existingEntry !== undefined;

	if (existing && existing.page.length >= MAX_FILES_PER_ORG && !isReplacement) {
		throw fileCountExceededError();
	}

	const contentHash = await contentHashFromArrayBuffer(normalized.bytes);
	const revision =
		resolveRevision(existingEntry, contentHash, Date.now()) ??
		recoverRevision(existingEntry, contentHash);
	const storageId = await ctx.storage.store(
		new Blob([normalized.bytes], { type: normalized.mimeType }),
	);
	const revisionInfo: PersistedRevisionInfo | undefined = revision
		? {
				previousContentHash: revision.previousContentHash,
				contentHash,
				revisedAt: revision.revisedAt,
				organizationId: request.organizationId,
				documentKey: normalized.key,
				title: normalized.title,
				sourceType: normalized.sourceType,
				...(normalized.sourceUrl ? { sourceUrl: normalized.sourceUrl } : {}),
			}
		: undefined;
	const metadata: KnowledgeMetadata = {
		storageId,
		uploadedBy: request.organizationId,
		filename: normalized.filename,
		category: normalized.category,
		visibility: normalized.visibility,
		connector: connector.kind,
		...(normalized.sourceUrl ? { sourceUrl: normalized.sourceUrl } : {}),
		...(revision ? { revisedAt: revision.revisedAt } : {}),
		...(revisionInfo ? { revisionInfo } : {}),
	};
	const contentUnchanged = existingEntry?.contentHash === contentHash;
	const metadataChanged =
		existingEntry !== undefined &&
		stableMetadata(existingEntry.metadata) !== stableMetadata(metadata);

	if (existingEntry !== undefined && contentUnchanged && metadataChanged) {
		await rag.delete(ctx, { entryId: existingEntry.entryId });
	}

	let entryId: EntryId;
	let created: boolean;

	try {
		const result = await rag.add(ctx, {
			namespace,
			text: normalized.text,
			key: normalized.key,
			metadata,
			contentHash,
		});
		entryId = result.entryId;
		created = result.created;
	} catch (error) {
		await ctx.storage.delete(storageId);
		throw error;
	}

	if (!created) {
		await ctx.storage.delete(storageId);
	}

	await captureDocumentRevision(ctx, {
		organizationId: revisionInfo?.organizationId ?? request.organizationId,
		documentKey: revisionInfo?.documentKey ?? normalized.key,
		title: revisionInfo?.title ?? normalized.title,
		sourceType: revisionInfo?.sourceType ?? normalized.sourceType,
		...((revisionInfo?.sourceUrl ?? normalized.sourceUrl)
			? {
					sourceUrl: revisionInfo?.sourceUrl ?? normalized.sourceUrl,
				}
			: {}),
		contentHash,
		entryId,
		created: true,
		revision,
	});

	return {
		entryId,
		created,
		key: normalized.key,
		contentHash,
	};
}

export function requireSourceText(text: string, label: string): string {
	if (text.trim().length === 0) {
		throw appError(ErrorCodes.BAD_REQUEST, `${label} has no content`);
	}
	return text;
}

export function decodeSourceText(
	bytes: ArrayBuffer | undefined,
	text: string | undefined,
): string {
	if (text !== undefined) return text;
	if (bytes === undefined) return "";
	return new TextDecoder().decode(bytes);
}

export function encodeSourceText(text: string): ArrayBuffer {
	return new TextEncoder().encode(text).buffer as ArrayBuffer;
}

export function visibilityFor(
	request: KnowledgeIngestRequest,
): KnowledgeVisibility {
	return knowledgeVisibility(request.isPublic === true);
}
