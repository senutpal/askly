import { v } from "convex/values";
import { DOCUMENT_REVISIONS_LIMIT } from "../lib/documentRevisions";
import { documentRevisionValidator } from "../lib/documentRevisionValidators";
import { authedQuery } from "../lib/functions";

export const listLatest = authedQuery({
	args: {},
	returns: v.array(documentRevisionValidator),
	handler: async (ctx) => {
		const revisions = await ctx.db
			.query("documentRevisions")
			.withIndex("by_organization_id_and_revised_at", (q) =>
				q.eq("organizationId", ctx.orgId),
			)
			.order("desc")
			.take(DOCUMENT_REVISIONS_LIMIT);

		return revisions.map((revision) => ({
			documentKey: revision.documentKey,
			title: revision.title,
			sourceType: revision.sourceType,
			sourceUrl: revision.sourceUrl,
			revisedAt: revision.revisedAt,
		}));
	},
});
