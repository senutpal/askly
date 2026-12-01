import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { documentRevisionSourceTypeValidator } from "../lib/documentRevisionValidators";

export const record = internalMutation({
	args: {
		organizationId: v.string(),
		documentKey: v.string(),
		title: v.string(),
		sourceType: documentRevisionSourceTypeValidator,
		sourceUrl: v.optional(v.string()),
		previousContentHash: v.string(),
		contentHash: v.string(),
		entryId: v.string(),
		revisedAt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.db.insert("documentRevisions", {
			organizationId: args.organizationId,
			documentKey: args.documentKey,
			title: args.title,
			sourceType: args.sourceType,
			...(args.sourceUrl ? { sourceUrl: args.sourceUrl } : {}),
			previousContentHash: args.previousContentHash,
			contentHash: args.contentHash,
			entryId: args.entryId,
			revisedAt: args.revisedAt,
		});

		return null;
	},
});
