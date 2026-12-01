import type { Entry } from "@convex-dev/rag";
import type { Infer } from "convex/values";
import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import type { documentRevisionSourceTypeValidator } from "./documentRevisionValidators";

export const DOCUMENT_REVISIONS_LIMIT = 10;

type DocumentRevisionSourceType = Infer<
	typeof documentRevisionSourceTypeValidator
>;

export const resolveRevision = (
	existing: Entry | undefined,
	contentHash: string,
	revisedAt: number,
) => {
	if (!existing?.contentHash || existing.contentHash === contentHash) {
		return null;
	}

	return { previousContentHash: existing.contentHash, revisedAt };
};

export const captureDocumentRevision = async (
	ctx: ActionCtx,
	args: {
		organizationId: string;
		documentKey: string;
		title: string;
		sourceType: DocumentRevisionSourceType;
		sourceUrl?: string;
		contentHash: string;
		entryId: string;
		created: boolean;
		revision: ReturnType<typeof resolveRevision>;
	},
) => {
	if (!args.created || !args.revision) return;

	await ctx.runMutation(internal.system.documentRevisions.record, {
		organizationId: args.organizationId,
		documentKey: args.documentKey,
		title: args.title,
		sourceType: args.sourceType,
		...(args.sourceUrl ? { sourceUrl: args.sourceUrl } : {}),
		previousContentHash: args.revision.previousContentHash,
		contentHash: args.contentHash,
		entryId: args.entryId,
		revisedAt: args.revision.revisedAt,
	});
};
