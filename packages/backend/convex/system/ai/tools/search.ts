import { createTool } from "@convex-dev/agent";
import { ConvexError } from "convex/values";
import z from "zod";
import { internal } from "../../../_generated/api";
import { buildAnswerContext } from "../../../lib/answerCitations";
import { ErrorCodes } from "../../../lib/errors";
import { isPublicKnowledge } from "../../../lib/knowledgeVisibility";
import { STRICT_REFUSAL_TOOL_RESULT } from "../../../lib/strictGrounding";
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

		const resolved = resolveAiSettings(settings);

		if (resolved.reembedRequired || activeJob) {
			throw new ConvexError({
				code: ErrorCodes.REEMBED_REQUIRED,
				message:
					"The knowledge base is being re-indexed for the new embedding model. Search will be available shortly.",
			});
		}

		const { rag, namespace } = await createOrganizationRAG(ctx, orgId);

		const searchResult = await rag.search(ctx, {
			namespace,
			query: args.query,
			limit: PUBLIC_SEARCH_FETCH_LIMIT,
			...(resolved.strictGrounded
				? { vectorScoreThreshold: resolved.retrievalThreshold }
				: {}),
		});

		const scoreByEntry = new Map<string, number>();
		for (const result of searchResult.results) {
			const score = scoreByEntry.get(result.entryId);
			scoreByEntry.set(
				result.entryId,
				score === undefined ? result.score : Math.max(score, result.score),
			);
		}

		const publicEntries = searchResult.entries
			.filter((entry) => isPublicKnowledge(entry.metadata))
			.slice(0, PUBLIC_SEARCH_RESULT_LIMIT)
			.map((entry) => ({
				...entry,
				score: scoreByEntry.get(entry.entryId),
			}));

		if (publicEntries.length === 0) {
			const lastMessage = conversation.lastMessage;
			const question =
				lastMessage?.role === "user" ? lastMessage.text : args.query;

			try {
				await ctx.runMutation(
					internal.system.faqGaps.recordUnansweredQuestion,
					{
						organizationId: orgId,
						question,
						threadId: ctx.threadId,
						conversationId: conversation._id,
					},
				);
			} catch (error) {
				console.error("Failed to record unanswered question", error);
			}

			if (resolved.strictGrounded) {
				await ctx.runMutation(internal.system.conversations.escalate, {
					threadId: ctx.threadId,
				});
				await ctx.scheduler.runAfter(
					0,
					internal.system.handoffPackets.generate,
					{ threadId: ctx.threadId },
				);
				return STRICT_REFUSAL_TOOL_RESULT;
			}

			return SEARCH_NO_ANSWER_MESSAGE;
		}

		const { contextText, citations } = buildAnswerContext(publicEntries);

		return JSON.stringify({ context: contextText, citations });
	},
});
