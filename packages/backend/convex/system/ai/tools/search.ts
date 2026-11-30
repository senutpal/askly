import { createTool } from "@convex-dev/agent";
import { ConvexError } from "convex/values";
import z from "zod";
import { internal } from "../../../_generated/api";
import { isPublicKnowledge } from "../../../lib/knowledgeVisibility";
import { buildRagContext } from "../../../lib/ragSafety";
import { SEARCH_NO_ANSWER_MESSAGE } from "../constants";
import { createOrganizationRAG } from "../rag";
import { resolveAiSettings } from "../settings";

const PUBLIC_SEARCH_FETCH_LIMIT = 20;
const PUBLIC_SEARCH_RESULT_LIMIT = 5;

export const search = createTool({
	description:
		"Search the Knowledge Base for relevant information to help answer user questions",
	args: z.object({
		query: z.string().describe("The search query to find relevant information"),
	}),
	handler: async (ctx, args) => {
		if (!ctx.threadId) {
			return "Missing Thread ID";
		}

		const conversation = await ctx.runQuery(
			internal.system.conversations.getByThreadId,
			{
				threadId: ctx.threadId,
			},
		);

		if (!conversation) {
			return "Conversation not found";
		}

		const orgId = conversation.organizationId;
		const [settings, activeJob] = await Promise.all([
			ctx.runQuery(internal.system.ai.settings.getForOrganization, {
				organizationId: orgId,
			}),
			ctx.runQuery(internal.system.reembed.getActiveJob, {
				organizationId: orgId,
			}),
		]);

		if (resolveAiSettings(settings).reembedRequired || activeJob) {
			throw new ConvexError({
				code: "REEMBED_REQUIRED",
				message:
					"The knowledge base is being re-indexed for the new embedding model. Search will be available shortly.",
			});
		}

		const { rag, namespace } = await createOrganizationRAG(ctx, orgId);
		const [settings, activeJob] = await Promise.all([
			ctx.runQuery(internal.system.ai.settings.getForOrganization, {
				organizationId: orgId,
			}),
			ctx.runQuery(internal.system.reembed.getActiveJob, {
				organizationId: orgId,
			}),
		]);

		if (resolveAiSettings(settings).reembedRequired || activeJob) {
			throw new ConvexError({
				code: "REEMBED_REQUIRED",
				message:
					"The knowledge base is being re-indexed for the new embedding model. Search will be available shortly.",
			});
		}

		const searchResult = await rag.search(ctx, {
			namespace,
			query: args.query,
			limit: PUBLIC_SEARCH_FETCH_LIMIT,
		});

		const publicEntries = searchResult.entries
			.filter((entry) => isPublicKnowledge(entry.metadata))
			.slice(0, PUBLIC_SEARCH_RESULT_LIMIT);

		if (publicEntries.length === 0) {
			return SEARCH_NO_ANSWER_MESSAGE;
		}

		const { contextText } = buildRagContext(
			publicEntries
				.map((entry) => entry.title)
				.filter((title): title is string => Boolean(title)),
			publicEntries.map((entry) => entry.text).join("\n\n---\n\n"),
		);

		return contextText;
	},
});
