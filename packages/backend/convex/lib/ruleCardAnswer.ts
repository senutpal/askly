import type { MessageDoc } from "@convex-dev/agent";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import type { RuleCardMatch } from "./ruleCardValidators";

export type RuleCardAnswerConversation = {
	_id: Id<"conversations">;
	threadId: string;
	organizationId: string;
	status: string;
	department?: string;
};

export type RuleCardAnswerResult = {
	assistantEvent: MessageDoc;
	answeredDocuments: string[];
};

export async function tryRuleCardAnswer(
	ctx: ActionCtx,
	params: {
		conversation: RuleCardAnswerConversation;
		prompt: string;
		promptMessageId: string;
	},
): Promise<RuleCardAnswerResult | null> {
	const { conversation, prompt, promptMessageId } = params;
	if (conversation.status !== "unresolved") return null;
	const matches = await ctx.runQuery(internal.system.ruleCards.matchPublished, {
		organizationId: conversation.organizationId,
		question: prompt,
		department: conversation.department ?? null,
	});
	const match: RuleCardMatch | undefined = matches[0];
	if (!match) return null;

	const escalate = match.action.type === "escalate";
	const content =
		match.action.type === "answer"
			? match.action.answer
			: (match.action.reason ?? "Conversation Escalated to a human operator");
	const assistantEvent = await ctx.runMutation(
		internal.system.ruleCards.saveRuleCardAnswer,
		{
			conversationId: conversation._id,
			threadId: conversation.threadId,
			promptMessageId,
			content,
			match,
			escalate,
			...(match.action.type === "escalate" &&
			match.action.department !== undefined
				? { department: match.action.department }
				: {}),
		},
	);
	if (!assistantEvent) return null;
	return { assistantEvent, answeredDocuments: [] };
}
