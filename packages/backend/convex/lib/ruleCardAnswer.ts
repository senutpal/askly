import { type MessageDoc, saveMessage } from "@convex-dev/agent";
import { components, internal } from "../_generated/api";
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

async function saveRuleCardMessage(
	ctx: ActionCtx,
	conversation: RuleCardAnswerConversation,
	content: string,
	match: RuleCardMatch,
): Promise<MessageDoc> {
	const { message } = await saveMessage(ctx, components.agent, {
		threadId: conversation.threadId,
		message: { role: "assistant", content },
		metadata: {
			provider: "rule-card",
			providerMetadata: {
				askly: {
					source: "ruleCard",
					ruleCardId: match.ruleCardId,
					cardKey: match.cardKey,
					versionId: match.versionId,
					versionNumber: match.versionNumber,
					priority: match.priority,
					matchScore: match.matchScore,
					matchedBy: match.matchedBy,
					citation: match.citation,
					...(match.provenance === undefined
						? {}
						: { provenance: match.provenance }),
				},
			},
		},
	});
	await ctx.runMutation(internal.system.conversations.updateLastMessage, {
		conversationId: conversation._id,
		text: content,
		role: "assistant",
		at: message._creationTime,
	});
	return message;
}

export async function tryRuleCardAnswer(
	ctx: ActionCtx,
	params: {
		conversation: RuleCardAnswerConversation;
		prompt: string;
		promptMessageId: string;
	},
): Promise<RuleCardAnswerResult | null> {
	const { conversation, prompt } = params;
	if (conversation.status !== "unresolved") return null;
	const matches = await ctx.runQuery(internal.system.ruleCards.matchPublished, {
		organizationId: conversation.organizationId,
		question: prompt,
		department: conversation.department ?? null,
	});
	const match = matches[0];
	if (!match) return null;

	if (match.action.type === "answer") {
		const assistantEvent = await saveRuleCardMessage(
			ctx,
			conversation,
			match.action.answer,
			match,
		);
		return { assistantEvent, answeredDocuments: [match.title] };
	}

	const escalateMessage =
		match.action.reason ?? "Conversation Escalated to a human operator";
	await ctx.runMutation(internal.system.conversations.escalate, {
		threadId: conversation.threadId,
	});
	const assistantEvent = await saveRuleCardMessage(
		ctx,
		conversation,
		escalateMessage,
		match,
	);
	await ctx.runMutation(internal.system.handoffPackets.generate, {
		threadId: conversation.threadId,
	});
	return { assistantEvent, answeredDocuments: [match.title] };
}
