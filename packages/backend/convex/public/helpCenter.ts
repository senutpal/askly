import type { EntryId } from "@convex-dev/rag";
import { v } from "convex/values";
import { query } from "../_generated/server";
import {
	HELP_CENTER_DEFAULT_LIMIT,
	HELP_CENTER_MAX_LIMIT,
	HELP_CENTER_SCAN_LIMIT,
	helpCenterDocumentResultValidator,
	helpCenterDocumentsValidator,
	isHelpCenterId,
	organizationStatusValidator,
} from "../lib/helpCenterValidators";
import {
	hasOrganizationRecord,
	publicEntryMetadata,
	readPublicDocumentContent,
	resolveHelpCenterSource,
	toDocumentSummary,
} from "./helpCenterHelpers";

const resolveLimit = (value: number | undefined): number => {
	if (value === undefined || !Number.isFinite(value)) {
		return HELP_CENTER_DEFAULT_LIMIT;
	}

	return Math.min(Math.max(Math.trunc(value), 1), HELP_CENTER_MAX_LIMIT);
};

export const organizationStatus = query({
	args: { organizationId: v.string() },
	returns: organizationStatusValidator,
	handler: async (ctx, args) => {
		if (!isHelpCenterId(args.organizationId)) {
			return { found: false };
		}

		const source = await resolveHelpCenterSource(ctx, args.organizationId);
		if (source) {
			return { found: true };
		}

		return {
			found: await hasOrganizationRecord(ctx, args.organizationId),
		};
	},
});

export const listDocuments = query({
	args: {
		organizationId: v.string(),
		limit: v.optional(v.number()),
	},
	returns: helpCenterDocumentsValidator,
	handler: async (ctx, args) => {
		if (!isHelpCenterId(args.organizationId)) {
			return { organizationFound: false, documents: [], hasMore: false };
		}

		const limit = resolveLimit(args.limit);
		const source = await resolveHelpCenterSource(ctx, args.organizationId);
		const organizationFound = source
			? true
			: await hasOrganizationRecord(ctx, args.organizationId);

		if (!source) {
			return { organizationFound, documents: [], hasMore: false };
		}

		const result = await source.rag.list(ctx, {
			namespaceId: source.namespaceId,
			status: "ready",
			order: "desc",
			limit: HELP_CENTER_SCAN_LIMIT,
		});

		const documents = result.page.flatMap((entry) => {
			const metadata = publicEntryMetadata(entry);
			if (!metadata || metadata.uploadedBy !== args.organizationId) {
				return [];
			}

			return [toDocumentSummary(entry, metadata)];
		});

		return {
			organizationFound,
			documents: documents.slice(0, limit),
			hasMore: documents.length > limit || !result.isDone,
		};
	},
});

export const getDocument = query({
	args: {
		organizationId: v.string(),
		entryId: v.string(),
	},
	returns: helpCenterDocumentResultValidator,
	handler: async (ctx, args) => {
		if (!isHelpCenterId(args.organizationId) || !isHelpCenterId(args.entryId)) {
			return null;
		}

		const source = await resolveHelpCenterSource(ctx, args.organizationId);
		if (!source) {
			return null;
		}

		const entry = await source.rag.getEntry(ctx, {
			entryId: args.entryId as EntryId,
		});
		const metadata = entry ? publicEntryMetadata(entry) : null;

		if (!entry || !metadata || metadata.uploadedBy !== args.organizationId) {
			return null;
		}

		const { content, truncated } = await readPublicDocumentContent(
			ctx,
			source,
			entry.entryId,
		);

		return {
			...toDocumentSummary(entry, metadata),
			content,
			truncated,
		};
	},
});
