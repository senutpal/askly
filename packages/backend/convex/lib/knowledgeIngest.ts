import { contentHashFromArrayBuffer, type EntryId } from "@convex-dev/rag";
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

	if (existing && existing.page.length >= MAX_FILES_PER_ORG) {
		throw fileCountExceededError();
	}

	const contentHash = await contentHashFromArrayBuffer(normalized.bytes);
	const revision = resolveRevision(
		existing?.page.find((entry) => entry.key === normalized.key),
		contentHash,
		Date.now(),
	);
	const storageId = await ctx.storage.store(
		new Blob([normalized.bytes], { type: normalized.mimeType }),
	);
	const metadata: EntryMetadata & {
		sourceUrl?: string;
		connector: KnowledgeConnectorKind;
	} = {
		storageId,
		uploadedBy: request.organizationId,
		filename: normalized.filename,
		category: normalized.category,
		visibility: normalized.visibility,
		connector: connector.kind,
		...(normalized.sourceUrl ? { sourceUrl: normalized.sourceUrl } : {}),
		...(revision ? { revisedAt: revision.revisedAt } : {}),
	};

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
		organizationId: request.organizationId,
		documentKey: normalized.key,
		title: normalized.title,
		sourceType: normalized.sourceType,
		...(normalized.sourceUrl ? { sourceUrl: normalized.sourceUrl } : {}),
		contentHash,
		entryId,
		created,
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
