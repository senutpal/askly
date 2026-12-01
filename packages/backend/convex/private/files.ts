import {
	contentHashFromArrayBuffer,
	type EntryId,
	vEntryId,
} from "@convex-dev/rag";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import {
	captureDocumentRevision,
	resolveRevision,
} from "../lib/documentRevisions";
import { ErrorCodes } from "../lib/errors";
import { extractTextContent } from "../lib/extractTextContent";
import { authedAction, authedMutation, authedQuery } from "../lib/functions";
import { knowledgeVisibility } from "../lib/knowledgeVisibility";
import { RATE_LIMITS } from "../lib/rateLimit";
import {
	fileCountExceededError,
	fileTooLargeError,
	MAX_FILE_BYTES,
	MAX_FILES_PER_ORG,
} from "../lib/uploadLimits";
import { fileListValidator, fileUploadValidator } from "../lib/validators";
import { createOrganizationRAG } from "../system/ai/rag";
import { resolveAiSettings } from "../system/ai/settings";
import {
	convertEntryToPublicFile,
	type EntryMetadata,
	guessMimeType,
	isEntryMetadata,
	resolveFileNamespace,
} from "./filesHelpers";

export type { PublicFile } from "./filesHelpers";

export const deleteFile = authedMutation({
	args: { entryId: vEntryId },
	returns: v.null(),
	handler: async (ctx, args) => {
		const settings = resolveAiSettings(
			await ctx.runQuery(internal.system.ai.settings.getForOrganization, {
				organizationId: ctx.orgId,
			}),
		);
		const resolved = await resolveFileNamespace(
			ctx,
			ctx.orgId,
			settings.embedding,
		);

		if (!resolved) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Invalid Namespace",
			});
		}

		const entry = await resolved.rag.getEntry(ctx, {
			entryId: args.entryId,
		});

		if (!entry) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Entry not Found",
			});
		}

		if (entry.metadata?.uploadedBy !== ctx.orgId) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Invalid Organization",
			});
		}

		const metadata = entry.metadata;

		if (isEntryMetadata(metadata)) {
			await ctx.storage.delete(metadata.storageId);
		}

		await resolved.rag.deleteAsync(ctx, {
			entryId: args.entryId,
		});

		return null;
	},
});

export const addFile = authedAction({
	args: {
		filename: v.string(),
		mimeType: v.string(),
		bytes: v.bytes(),
		category: v.optional(v.string()),
		isPublic: v.optional(v.boolean()),
	},
	returns: fileUploadValidator,
	handler: async (ctx, args) => {
		const { bytes, filename, category, isPublic } = args;

		if (bytes.byteLength > MAX_FILE_BYTES) {
			throw fileTooLargeError();
		}

		await ctx.runMutation(internal.system.rateLimit.consume, {
			key: `upload:org:${ctx.orgId}`,
			...RATE_LIMITS.uploadPerOrganization,
		});

		const mimeType = args.mimeType || guessMimeType(filename, bytes);

		const { rag, namespace } = await createOrganizationRAG(ctx, ctx.orgId);

		const currentNamespace = await rag.getNamespace(ctx, { namespace });
		const existing = currentNamespace
			? await rag.list(ctx, {
					namespaceId: currentNamespace.namespaceId,
					limit: MAX_FILES_PER_ORG + 1,
				})
			: null;

		if (existing && existing.page.length >= MAX_FILES_PER_ORG) {
			throw fileCountExceededError();
		}

		const blob = new Blob([bytes], { type: mimeType });
		const storageId = await ctx.storage.store(blob);
		const contentHash = await contentHashFromArrayBuffer(bytes);
		const revision = resolveRevision(
			existing?.page.find((entry) => entry.key === filename),
			contentHash,
			Date.now(),
		);

		let entryId: EntryId;
		let created: boolean;

		try {
			const text = await extractTextContent(ctx, {
				storageId,
				filename,
				bytes,
				mimeType,
				organizationId: ctx.orgId,
			});

			const result = await rag.add(ctx, {
				namespace,
				text,
				key: filename,
				metadata: {
					storageId,
					uploadedBy: ctx.orgId,
					filename,
					category: category ?? null,
					visibility: knowledgeVisibility(isPublic === true),
					...(revision ? { revisedAt: revision.revisedAt } : {}),
				} satisfies EntryMetadata,
				contentHash,
			});

			entryId = result.entryId;
			created = result.created;
		} catch (error) {
			await ctx.storage.delete(storageId);
			throw error;
		}

		await captureDocumentRevision(ctx, {
			organizationId: ctx.orgId,
			documentKey: filename,
			title: filename,
			sourceType: "upload",
			contentHash,
			entryId,
			created,
			revision,
		});

		let url: string | null = null;

		if (!created) {
			await ctx.storage.delete(storageId);

			const existingEntry = await rag.getEntry(ctx, { entryId });
			const existingMetadata = existingEntry?.metadata;

			url =
				existingMetadata && isEntryMetadata(existingMetadata)
					? await ctx.storage.getUrl(existingMetadata.storageId)
					: null;
		} else {
			url = await ctx.storage.getUrl(storageId);
		}

		return {
			url,
			entryId,
		};
	},
});

export const list = authedQuery({
	args: {
		paginationOpts: paginationOptsValidator,
		status: v.optional(
			v.union(v.literal("ready"), v.literal("pending"), v.literal("all")),
		),
	},
	returns: fileListValidator,
	handler: async (ctx, args) => {
		const settings = resolveAiSettings(
			await ctx.runQuery(internal.system.ai.settings.getForOrganization, {
				organizationId: ctx.orgId,
			}),
		);
		const resolved = await resolveFileNamespace(
			ctx,
			ctx.orgId,
			settings.embedding,
		);

		if (!resolved) {
			return { page: [], isDone: true, continueCursor: "" };
		}

		if (args.status === "pending") {
			const results = await resolved.rag.list(ctx, {
				namespaceId: resolved.namespaceId,
				paginationOpts: args.paginationOpts,
				status: "pending",
			});
			const files = await Promise.all(
				results.page.map((entry) => convertEntryToPublicFile(ctx, entry)),
			);
			return {
				page: files,
				isDone: results.isDone,
				continueCursor: results.continueCursor,
			};
		}

		if (args.status === "ready") {
			const results = await resolved.rag.list(ctx, {
				namespaceId: resolved.namespaceId,
				paginationOpts: args.paginationOpts,
				status: "ready",
			});
			const files = await Promise.all(
				results.page.map((entry) => convertEntryToPublicFile(ctx, entry)),
			);
			return {
				page: files,
				isDone: results.isDone,
				continueCursor: results.continueCursor,
			};
		}

		const isFirstPage = args.paginationOpts.cursor === null;

		const pendingResults = isFirstPage
			? await resolved.rag.list(ctx, {
					namespaceId: resolved.namespaceId,
					status: "pending",
					limit: 20,
				})
			: null;

		const results = await resolved.rag.list(ctx, {
			namespaceId: resolved.namespaceId,
			paginationOpts: args.paginationOpts,
			status: "ready",
		});

		const readyFiles = await Promise.all(
			results.page.map((entry) => convertEntryToPublicFile(ctx, entry)),
		);

		const pendingFiles = pendingResults
			? await Promise.all(
					pendingResults.page.map((entry) =>
						convertEntryToPublicFile(ctx, entry),
					),
				)
			: [];

		return {
			page: [...pendingFiles, ...readyFiles],
			isDone: results.isDone,
			continueCursor: results.continueCursor,
		};
	},
});
