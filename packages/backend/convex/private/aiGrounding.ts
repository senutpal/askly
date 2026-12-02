import { v } from "convex/values";
import {
	DEFAULT_AI_MODEL,
	DEFAULT_AI_PROVIDER,
	getEmbeddingConfig,
} from "../lib/aiProviders";
import { auditActorFromIdentity } from "../lib/audit";
import { authedMutation, authedQuery } from "../lib/functions";
import {
	DEFAULT_RETRIEVAL_THRESHOLD,
	normalizeRetrievalThreshold,
} from "../lib/strictGrounding";
import { uniqueDoc } from "../lib/uniqueDoc";
import { groundingSettingsValidator } from "../lib/validators";
import { record } from "../system/audit";

export const get = authedQuery({
	args: {},
	returns: groundingSettingsValidator,
	handler: async (ctx) => {
		const settings = await uniqueDoc(
			ctx.db
				.query("aiSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", ctx.orgId),
				),
		);

		return {
			strictGrounded: settings?.strictGrounded ?? false,
			retrievalThreshold: normalizeRetrievalThreshold(
				settings?.retrievalThreshold ?? DEFAULT_RETRIEVAL_THRESHOLD,
			),
		};
	},
});

export const save = authedMutation({
	args: {
		strictGrounded: v.boolean(),
		retrievalThreshold: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const settings = await uniqueDoc(
			ctx.db
				.query("aiSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", ctx.orgId),
				),
		);
		const values = {
			strictGrounded: args.strictGrounded,
			retrievalThreshold: normalizeRetrievalThreshold(args.retrievalThreshold),
			updatedAt: Date.now(),
		};

		if (settings) {
			await ctx.db.patch(settings._id, values);
		} else {
			const embedding = getEmbeddingConfig(DEFAULT_AI_PROVIDER);
			await ctx.db.insert("aiSettings", {
				organizationId: ctx.orgId,
				provider: DEFAULT_AI_PROVIDER,
				model: DEFAULT_AI_MODEL,
				embeddingProvider: embedding.provider,
				embeddingModel: embedding.model,
				embeddingDimension: embedding.dimension,
				reembedRequired: false,
				...values,
			});
		}

		await record(ctx, {
			organizationId: ctx.orgId,
			action: "aiSettings.grounding",
			actor: auditActorFromIdentity(ctx.identity),
			target: args.strictGrounded ? "strict" : "standard",
		});

		return null;
	},
});
