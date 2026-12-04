import type { MessageDoc } from "@convex-dev/agent";
import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import { createSupportAgent } from "../system/ai/agents/supportAgent";
import { escalateConversation } from "../system/ai/tools/escalateConversation";
import { resolveConversation } from "../system/ai/tools/resolveConversation";
import { search } from "../system/ai/tools/search";
import {
	extractCitationsFromMessages,
	finalizeGroundedAnswer,
} from "./answerCitations";
import { type AnswerLanguage, detectLanguage } from "./languageDetection";
import type { PedagogyMode } from "./pedagogy";
import {
	type RuleCardAnswerConversation,
	tryRuleCardAnswer,
} from "./ruleCardAnswer";
import { untrustedVoiceContextMessage } from "./untrustedVoiceContext";

type SupportAgent = Awaited<ReturnType<typeof createSupportAgent>>;

export type DispatchedAnswer = {
	assistantEvent?: MessageDoc;
	answeredDocuments: string[];
};

export async function dispatchAnswer(
	ctx: ActionCtx,
	params: {
		agent?: SupportAgent | null;
		conversation: RuleCardAnswerConversation;
		prompt: string;
		promptMessageId: string;
		language?: AnswerLanguage;
		pedagogy?: PedagogyMode | null;
	},
): Promise<DispatchedAnswer> {
	const { conversation, prompt, promptMessageId } = params;

	const ruleCard = await tryRuleCardAnswer(ctx, {
		conversation,
		prompt,
		promptMessageId,
	});
	if (ruleCard) return ruleCard;

	if (
		(
			await ctx.runQuery(internal.system.conversations.getByThreadId, {
				threadId: conversation.threadId,
			})
		)?.status === "unresolved"
	) {
		const agent =
			params.agent ??
			(await createSupportAgent(
				ctx,
				conversation.organizationId,
				params.language ?? detectLanguage(prompt).language,
				params.pedagogy ?? null,
			));
		const result = await agent.generateText(
			ctx,
			{ threadId: conversation.threadId },
			{
				promptMessageId,
				tools: {
					escalateConversationTool: escalateConversation,
					resolveConversationTool: resolveConversation,
					searchTool: search,
				},
			},
			{
				contextHandler: async (actionCtx, contextArgs) => {
					const untrustedVoice = await untrustedVoiceContextMessage(
						actionCtx,
						conversation.threadId,
					);
					return untrustedVoice
						? [untrustedVoice, ...contextArgs.allMessages]
						: contextArgs.allMessages;
				},
			},
		);
		const lastOutput = result.savedMessages
			?.filter((message) => (message.text ?? "").trim().length > 0)
			.at(-1);
		if (lastOutput) {
			await finalizeGroundedAnswer(
				ctx,
				conversation._id,
				lastOutput,
				result.savedMessages ?? [],
			);
			return {
				assistantEvent: lastOutput,
				answeredDocuments: extractCitationsFromMessages(
					result.savedMessages ?? [],
				).map((citation) => citation.title),
			};
		}
	}

	return { answeredDocuments: [] };
}
