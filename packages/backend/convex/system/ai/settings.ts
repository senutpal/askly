import { ConvexError, v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import { internalMutation, internalQuery } from "../../_generated/server";
import {
	type AiProvider,
	aiProviderValidator,
	DEFAULT_AI_MODEL,
	DEFAULT_AI_PROVIDER,
	type EmbeddingConfig,
	embeddingProviderValidator,
	getEmbeddingConfig,
	pluginServiceForProvider,
	requiresReembed,
} from "../../lib/aiProviders";
import { auditActorValidator } from "../../lib/audit";
import { ErrorCodes } from "../../lib/errors";
import { normalizeRetrievalThreshold } from "../../lib/strictGrounding";
import { uniqueDoc } from "../../lib/uniqueDoc";
import { aiSettingsDocValidator } from "../../lib/validators";
import { record } from "../audit";

export type ResolvedAiSettings = {
	provider: AiProvider;
	model: string;
	baseUrl?: string;
	embedding: EmbeddingConfig;
	reembedRequired: boolean;
	strictGrounded: boolean;
	retrievalThreshold: number;
};

export const resolveAiSettings = (
	settings: Doc<"aiSettings"> | null,
): ResolvedAiSettings => {
	if (settings) {
		return {
			provider: settings.provider,
			model: settings.model,
			baseUrl: settings.baseUrl,
			embedding: {
				provider: settings.embeddingProvider,
				model: settings.embeddingModel,
				dimension: settings.embeddingDimension,
			},
			reembedRequired: settings.reembedRequired,
			strictGrounded: settings.strictGrounded ?? false,
			retrievalThreshold: normalizeRetrievalThreshold(
				settings.retrievalThreshold,
			),
		};
	}

	return {
		provider: DEFAULT_AI_PROVIDER,
		model: DEFAULT_AI_MODEL,
		embedding: getEmbeddingConfig(DEFAULT_AI_PROVIDER),
		reembedRequired: false,
		strictGrounded: false,
		retrievalThreshold: normalizeRetrievalThreshold(undefined),
	};
};

export const getForOrganization = internalQuery({
	args: { organizationId: v.string() },
	returns: v.union(aiSettingsDocValidator, v.null()),
	handler: async (ctx, args) => {
		return await uniqueDoc(
			ctx.db
				.query("aiSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", args.organizationId),
				),
		);
	},
});

export const upsert = internalMutation({
	args: {
		organizationId: v.string(),
		provider: aiProviderValidator,
		model: v.string(),
		baseUrl: v.optional(v.string()),
		embeddingProvider: embeddingProviderValidator,
		embeddingModel: v.string(),
		embeddingDimension: v.number(),
		acknowledgeReembed: v.boolean(),
		actor: v.optional(auditActorValidator),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const existing = await uniqueDoc(
			ctx.db
				.query("aiSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", args.organizationId),
				),
		);

		const current = resolveAiSettings(existing);
		const embedding: EmbeddingConfig = {
			provider: args.embeddingProvider,
			model: args.embeddingModel,
			dimension: args.embeddingDimension,
		};
		const embeddingChanged = requiresReembed(current.embedding, embedding);

		if (embeddingChanged && !args.acknowledgeReembed) {
			throw new ConvexError({
				code: ErrorCodes.REEMBED_REQUIRED,
				message:
					"Changing the embedding provider requires re-embedding the knowledge base. Acknowledge the warning to continue.",
			});
		}

		const reembedFrom = embeddingChanged
			? current.reembedRequired
				? (existing?.reembedFrom ?? getEmbeddingConfig(DEFAULT_AI_PROVIDER))
				: { ...current.embedding }
			: existing?.reembedFrom;

		const values = {
			provider: args.provider,
			model: args.model,
			baseUrl: args.baseUrl,
			embeddingProvider: args.embeddingProvider,
			embeddingModel: args.embeddingModel,
			embeddingDimension: args.embeddingDimension,
			reembedRequired: embeddingChanged || current.reembedRequired,
			reembedFrom,
			updatedAt: Date.now(),
		};

		if (existing) {
			await ctx.db.patch(existing._id, values);
		} else {
			await ctx.db.insert("aiSettings", {
				organizationId: args.organizationId,
				...values,
			});
		}

		await record(ctx, {
			organizationId: args.organizationId,
			action: "aiSettings.save",
			actor: args.actor ?? { subject: "system" },
			target: args.provider,
		});

		return null;
	},
});

export const removeKey = internalMutation({
	args: {
		organizationId: v.string(),
		provider: aiProviderValidator,
		actor: v.optional(auditActorValidator),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const settings = await uniqueDoc(
			ctx.db
				.query("aiSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", args.organizationId),
				),
		);

		const current = resolveAiSettings(settings);

		if (args.provider === current.provider) {
			throw new ConvexError({
				code: ErrorCodes.KEY_IN_USE,
				message: "Switch to another provider before removing this key.",
			});
		}

		if (args.provider === current.embedding.provider) {
			throw new ConvexError({
				code: ErrorCodes.KEY_IN_USE,
				message:
					"This key is used for knowledge base embeddings. Switch providers before removing it.",
			});
		}

		const plugin = await uniqueDoc(
			ctx.db
				.query("plugins")
				.withIndex("by_organization_id_and_service", (q) =>
					q
						.eq("organizationId", args.organizationId)
						.eq("service", pluginServiceForProvider(args.provider)),
				),
		);

		if (plugin) {
			await ctx.db.delete(plugin._id);
		}

		await record(ctx, {
			organizationId: args.organizationId,
			action: "aiSettings.removeKey",
			actor: args.actor ?? { subject: "system" },
			target: args.provider,
		});

		return null;
	},
});

export const setReembedRequired = internalMutation({
	args: {
		organizationId: v.string(),
		reembedRequired: v.boolean(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const existing = await uniqueDoc(
			ctx.db
				.query("aiSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", args.organizationId),
				),
		);

		if (existing) {
			await ctx.db.patch(existing._id, {
				reembedRequired: args.reembedRequired,
			});
		}

		return null;
	},
});
