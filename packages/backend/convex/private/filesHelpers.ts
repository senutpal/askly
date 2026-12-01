import {
	type Entry,
	type EntryId,
	guessMimeTypeFromContents,
	guessMimeTypeFromExtension,
} from "@convex-dev/rag";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import {
	DEFAULT_AI_PROVIDER,
	type EmbeddingConfig,
	getEmbeddingConfig,
} from "../lib/aiProviders";
import type { KnowledgeVisibility } from "../lib/knowledgeVisibility";
import { createRagForEmbedding } from "../system/ai/rag";

export const resolveFileNamespace = async (
	ctx: QueryCtx,
	organizationId: string,
	embedding: EmbeddingConfig,
) => {
	const active = createRagForEmbedding(organizationId, embedding);
	const activeNamespace = await active.rag.getNamespace(ctx, {
		namespace: active.namespace,
	});

	if (activeNamespace) {
		return { rag: active.rag, namespaceId: activeNamespace.namespaceId };
	}

	const legacy = createRagForEmbedding(
		organizationId,
		getEmbeddingConfig(DEFAULT_AI_PROVIDER),
	);
	const legacyNamespace = await legacy.rag.getNamespace(ctx, {
		namespace: legacy.namespace,
	});

	return legacyNamespace
		? { rag: legacy.rag, namespaceId: legacyNamespace.namespaceId }
		: null;
};

export function guessMimeType(filename: string, bytes: ArrayBuffer): string {
	return (
		guessMimeTypeFromExtension(filename) ||
		guessMimeTypeFromContents(bytes) ||
		"application/octet-stream"
	);
}

export type PublicFile = {
	id: EntryId;
	name: string;
	type: string;
	size: string;
	status: "ready" | "processing" | "error";
	url: string | null;
	category?: string;
	revisedAt?: number;
};

export type EntryMetadata = {
	storageId: Id<"_storage">;
	uploadedBy: string;
	filename: string;
	category: string | null;
	visibility?: KnowledgeVisibility;
	revisedAt?: number;
};

export function isEntryMetadata(value: unknown): value is EntryMetadata {
	if (typeof value !== "object" || value === null) {
		return false;
	}

	return (
		"storageId" in value &&
		typeof value.storageId === "string" &&
		"uploadedBy" in value &&
		typeof value.uploadedBy === "string" &&
		"filename" in value &&
		typeof value.filename === "string" &&
		"category" in value &&
		(value.category === null || typeof value.category === "string") &&
		(!("revisedAt" in value) || typeof value.revisedAt === "number")
	);
}

export async function convertEntryToPublicFile(
	ctx: QueryCtx,
	entry: Entry,
): Promise<PublicFile> {
	const rawMetadata = entry.metadata;
	const metadata = isEntryMetadata(rawMetadata) ? rawMetadata : null;
	const storageId = metadata?.storageId ?? null;

	let fileSize = "unknown";
	let hasStorage = false;

	if (storageId) {
		try {
			const storageMetadata = await ctx.db.system.get(storageId);

			if (storageMetadata) {
				fileSize = formatFileSize(storageMetadata.size);
				hasStorage = true;
			}
		} catch (error) {
			console.error("Failed to get storage metadata:", error);
		}
	}
	const filename = entry.key || "Unknown";
	const extension = filename.split(".").pop()?.toLowerCase() || "txt";

	let status: "ready" | "processing" | "error" = "error";

	if (entry.status === "ready") {
		status = "ready";
	} else if (entry.status === "pending") {
		status = storageId && !hasStorage ? "error" : "processing";
	}

	const url = storageId ? await ctx.storage.getUrl(storageId) : null;

	return {
		id: entry.entryId,
		name: filename,
		type: extension,
		size: fileSize,
		status,
		url,
		category: metadata?.category || undefined,
		revisedAt: metadata?.revisedAt,
	};
}

function formatFileSize(bytes: number): string {
	if (bytes === 0) {
		return "0 B";
	}
	const k = 1024;
	const sizes = ["B", "KB", "MB", "GB"];
	const i = Math.floor(Math.log(bytes) / Math.log(k));

	return `${Number.parseFloat((bytes / k ** i).toFixed(1))} ${sizes[i]}`;
}
