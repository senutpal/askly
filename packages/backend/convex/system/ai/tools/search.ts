import { createTool } from "@convex-dev/agent";
import { generateText } from "ai";
import z from "zod";
import { internal } from "../../../_generated/api";
import { buildRagContext, validateRagAnswer } from "../../../lib/ragSafety";
import { supportAgent } from "../agents/supportAgent";
import { getOrganizationLanguageModel } from "../config";
import {
	SEARCH_INTERPRETER_PROMPT,
	SEARCH_NO_ANSWER_MESSAGE,
} from "../constants";
import { createOrganizationRAG } from "../rag";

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
		const { rag, namespace } = await createOrganizationRAG(ctx, orgId);

		const searchResult = await rag.search(ctx, {
			namespace,
			query: args.query,
			limit: 5,
		});

		if (searchResult.entries.length === 0) {
			await supportAgent.saveMessage(ctx, {
				threadId: ctx.threadId,
				message: { role: "assistant", content: SEARCH_NO_ANSWER_MESSAGE },
			});
			return SEARCH_NO_ANSWER_MESSAGE;
		}

		const { contextText, canaries } = buildRagContext(
			searchResult.entries
				.map((entry) => entry.title)
				.filter((title): title is string => Boolean(title)),
			searchResult.text,
		);

		const { model } = await getOrganizationLanguageModel(ctx, orgId);

		const response = await generateText({
			model,
			messages: [
				{
					role: "system",
					content: SEARCH_INTERPRETER_PROMPT,
				},
				{
					role: "user",
					content: `User asked: "${args.query}"\n\nSearch Results:\n${contextText}`,
				},
			],
		});

		const answer =
			validateRagAnswer(response.text, canaries) ?? SEARCH_NO_ANSWER_MESSAGE;

		await supportAgent.saveMessage(ctx, {
			threadId: ctx.threadId,
			message: {
				role: "assistant",
				content: answer,
			},
		});

		return answer;
	},
});
