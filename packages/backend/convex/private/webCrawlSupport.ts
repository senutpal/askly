import { contentHashFromArrayBuffer } from "@convex-dev/rag";
import { ConvexError } from "convex/values";
import { parseHTML } from "linkedom";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx, QueryCtx } from "../_generated/server";
import {
	captureDocumentRevision,
	resolveRevision,
} from "../lib/documentRevisions";
import { ErrorCodes } from "../lib/errors";
import { extractTextContent } from "../lib/extractTextContent";
import { INTERNAL_KNOWLEDGE_VISIBILITY } from "../lib/knowledgeVisibility";
import { MAX_FILES_PER_ORG } from "../lib/uploadLimits";
import {
	assertPublicUrl,
	fetchPublicUrl,
	MAX_CRAWL_DEPTH,
} from "../lib/webCrawler";
import type { createOrganizationRAG } from "../system/ai/rag";
import type { ResourceImportResult } from "./webCrawlValidators";

export async function requireOrgId(
	ctx: Pick<QueryCtx, "auth">,
): Promise<string> {
	const identity = await ctx.auth.getUserIdentity();
	if (identity === null) {
		throw new ConvexError({
			code: ErrorCodes.UNAUTHORIZED,
			message: "Identity Not Found",
		});
	}

	const orgId = identity.orgId as string | undefined;
	if (!orgId) {
		throw new ConvexError({
			code: ErrorCodes.UNAUTHORIZED,
			message: "Organization Not Found",
		});
	}

	return orgId;
}

export function clampDepth(maxDepth: number): number {
	if (!Number.isFinite(maxDepth)) return 1;
	return Math.max(0, Math.min(MAX_CRAWL_DEPTH, Math.floor(maxDepth)));
}

export function sanitizeFilename(input: string): string {
	const cleaned = input
		.replace(/[\\/:*?"<>|\p{Cc}]/gu, " ")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, 80);
	return cleaned || "page";
}

export function guessMimeType(filename: string): string {
	const ext = filename.split(".").pop()?.toLowerCase() ?? "";
	const mimeTypes: Record<string, string> = {
		pdf: "application/pdf",
		jpg: "image/jpeg",
		jpeg: "image/jpeg",
		png: "image/png",
		gif: "image/gif",
		webp: "image/webp",
	};
	return mimeTypes[ext] || "application/octet-stream";
}

export async function fetchPageText(
	url: string,
	title: string,
	ctx: ActionCtx,
): Promise<string> {
	const response = await fetchPublicUrl(
		url,
		{
			timeout: 15000,
			responseType: "text",
			maxContentLength: 10 * 1024 * 1024,
		},
		ctx,
	);
	const { document } = parseHTML(String(response.data));
	return extractTextFromPage(document, title);
}

function extractTextFromPage(document: Document, title: string): string {
	const body = document.body ?? document;
	const cloned = body.cloneNode(true) as Element;

	const unwanted = Array.from(
		cloned.querySelectorAll(
			"script, style, nav, footer, header, aside, iframe, noscript",
		),
	);
	for (const el of unwanted) {
		el.remove();
	}

	const text = (cloned.textContent ?? "")
		.replace(/\s+/g, " ")
		.replace(/\n\s*\n/g, "\n")
		.trim();

	return `# ${title}\n\n${text}`;
}

export async function importResource(
	ctx: ActionCtx,
	orgId: string,
	jobId: Id<"crawlJobs">,
	resourceId: Id<"crawlResults">,
	orgRag: Awaited<ReturnType<typeof createOrganizationRAG>>["rag"],
	namespace: string,
	signature: string,
): Promise<ResourceImportResult> {
	const resource = await ctx.runQuery(internal.private.webCrawl.getResource, {
		resourceId,
	});
	if (!resource) {
		return {
			resourceId,
			success: false,
			error: "Resource not found",
			url: "",
			title: "",
		};
	}
	if (resource.jobId !== jobId) {
		return {
			resourceId,
			success: false,
			error: "Resource does not belong to this job",
			url: "",
			title: "",
		};
	}
	if (
		resource.addedToKnowledgeBase &&
		resource.embeddingSignature === signature
	) {
		return {
			resourceId,
			success: true,
			error: "Already in knowledge base",
			url: resource.url,
			title: resource.title,
		};
	}

	assertPublicUrl(resource.url);

	let filename = sanitizeFilename(resource.title);
	let bytes: ArrayBuffer;
	let mimeType: string;

	if (resource.type === "text") {
		const pageText = resource.text
			? `# ${resource.title}\n\n${resource.text}`
			: await fetchPageText(resource.url, resource.title, ctx);

		const titlePrefix = `# ${resource.title}\n\n`;
		const textOnly = (
			resource.text ??
			(pageText.startsWith(titlePrefix)
				? pageText.slice(titlePrefix.length)
				: pageText)
		).trim();
		if (!textOnly) {
			return {
				resourceId,
				success: false,
				error:
					"Page has no extractable text (client-rendered JavaScript sites are not supported)",
				url: resource.url,
				title: resource.title,
			};
		}

		filename = `${filename.replace(/\.txt$/i, "")}.txt`;
		bytes = new TextEncoder().encode(pageText).buffer as ArrayBuffer;
		mimeType = "text/plain";
	} else {
		const response = await fetchPublicUrl(
			resource.url,
			{
				responseType: "arraybuffer",
				timeout: 30000,
				maxContentLength: 10 * 1024 * 1024,
			},
			ctx,
		);
		bytes = response.data as ArrayBuffer;
		mimeType =
			(response.headers["content-type"] as string | undefined) ||
			guessMimeType(filename);
	}

	const blob = new Blob([bytes], { type: mimeType });
	const storageId = await ctx.storage.store(blob);
	let text: string;
	try {
		text = await extractTextContent(ctx, {
			storageId,
			filename,
			bytes,
			mimeType,
			organizationId: orgId,
		});
	} catch (error) {
		await ctx.storage.delete(storageId);
		throw error;
	}
	const contentHash = await contentHashFromArrayBuffer(bytes);
	const namespaceDocument = await orgRag.getNamespace(ctx, { namespace });
	const existingEntries = namespaceDocument
		? await orgRag.list(ctx, {
				namespaceId: namespaceDocument.namespaceId,
				limit: MAX_FILES_PER_ORG,
			})
		: null;
	const revision = resolveRevision(
		existingEntries?.page.find((entry) => entry.key === filename),
		contentHash,
		Date.now(),
	);
	const { entryId, created } = await orgRag.add(ctx, {
		namespace,
		text,
		key: filename,
		metadata: {
			storageId,
			uploadedBy: orgId,
			filename,
			category: "web-crawl",
			sourceUrl: resource.url,
			crawledAt: Date.now(),
			visibility: INTERNAL_KNOWLEDGE_VISIBILITY,
			...(revision ? { revisedAt: revision.revisedAt } : {}),
		},
		contentHash,
	});
	if (!created) {
		await ctx.storage.delete(storageId);
	}
	await captureDocumentRevision(ctx, {
		organizationId: orgId,
		documentKey: filename,
		title: resource.title || filename,
		sourceType: "web",
		sourceUrl: resource.url,
		contentHash,
		entryId,
		created,
		revision,
	});
	await ctx.runMutation(internal.private.webCrawl.markAsAdded, {
		resourceId,
		embeddingSignature: signature,
	});
	return {
		resourceId,
		success: true,
		entryId,
		url: resource.url,
		title: resource.title,
	};
}
