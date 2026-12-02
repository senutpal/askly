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
		const existing = await ctx.db
			.query("documentRevisions")
			.withIndex("by_organization_id_and_revised_at", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.filter((q) =>
				q.and(
					q.eq(q.field("documentKey"), args.documentKey),
					q.eq(q.field("previousContentHash"), args.previousContentHash),
					q.eq(q.field("contentHash"), args.contentHash),
					q.eq(q.field("entryId"), args.entryId),
					q.eq(q.field("revisedAt"), args.revisedAt),
				),
			)
			.first();

		if (existing) return null;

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
