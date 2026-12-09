import { saveMessage } from "@convex-dev/agent";
import { components, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import {
	extractCitationsFromMessages,
	finalizeGroundedAnswer,
} from "../lib/answerCitations";
import { detectLanguage } from "../lib/languageDetection";
import type { PluginService, Secret } from "../lib/validators";
import { emitMessageCreatedPairForConversation } from "../lib/webhookEvents";
import { createSupportAgent, supportAgent } from "./ai/agents/supportAgent";
import { escalateConversation } from "./ai/tools/escalateConversation";
import { resolveConversation } from "./ai/tools/resolveConversation";
import { search } from "./ai/tools/search";

export type ChannelOrganizationResolution = {
	organizationId: string;
	secret: Secret;
};

export const resolveChannelOrganization = async (
	ctx: ActionCtx,
	args: { service: PluginService; matchKey: string; matchValue: string },
): Promise<ChannelOrganizationResolution | null> => {
	const plugins = await ctx.runQuery(internal.system.plugins.listByService, {
		service: args.service,
	});

	for (const plugin of plugins) {
		try {
			const secret = await ctx.runAction(
				internal.system.secrets.getByOrganizationIdAndService,
				{
					organizationId: plugin.organizationId,
					service: args.service,
				},
			);
			if (
				secret &&
				typeof secret === "object" &&
				args.matchKey in secret &&
				(secret as Record<string, unknown>)[args.matchKey] === args.matchValue
			) {
				return { organizationId: plugin.organizationId, secret };
			}
		} catch {
			void 0;
		}
	}

	return null;
};

export const findOrCreateContactSession = async (
	ctx: ActionCtx,
	args: { organizationId: string; name: string; email: string },
) => {
	let session = await ctx.runQuery(
		internal.system.contactSessions.findByOrganizationAndEmail,
		{ organizationId: args.organizationId, email: args.email },
	);
	if (!session) {
		const sessionId = await ctx.runMutation(
			internal.system.contactSessions.createForChannel,
			{
				organizationId: args.organizationId,
				name: args.name,
				email: args.email,
			},
		);
		session = await ctx.runQuery(internal.system.contactSessions.getOne, {
			contactSessionId: sessionId,
		});
	}
	return session;
};

export const findOrCreateChannelConversation = async (
	ctx: ActionCtx,
	args: { contactSessionId: Id<"contactSessions">; organizationId: string },
) => {
	const conversation = await ctx.runQuery(
		internal.system.channelConversations.getLatestByContactSession,
		{ contactSessionId: args.contactSessionId },
	);
	let conversationId: Id<"conversations">;
	if (conversation && conversation.status !== "resolved") {
		conversationId = conversation._id;
	} else {
		conversationId = await ctx.runMutation(
			internal.system.channelConversations.createForChannel,
			{
				contactSessionId: args.contactSessionId,
				organizationId: args.organizationId,
			},
		);
	}

	const fetchedConversation = await ctx.runQuery(
		internal.system.channelConversations.getById,
		{ conversationId },
	);
	return fetchedConversation;
};

export type ChannelInboundArgs = {
	organizationId: string;
	email: string;
	name: string;
	text: string;
	idempotencyKey: string;
};

export type ChannelInboundResult = {
	replyText?: string;
};

export const processChannelInbound = async (
	ctx: ActionCtx,
	args: ChannelInboundArgs,
): Promise<ChannelInboundResult | null> => {
	const session = await findOrCreateContactSession(ctx, {
		organizationId: args.organizationId,
		name: args.name,
		email: args.email,
	});
	if (!session) return null;

	const conversation = await findOrCreateChannelConversation(ctx, {
		contactSessionId: session._id,
		organizationId: args.organizationId,
	});
	if (!conversation) return null;

	const conversationId = conversation._id;
	const organizationId = args.organizationId;
	const threadId = conversation.threadId;
	const idempotencyKey = args.idempotencyKey;

	const claim = await ctx.runMutation(
		internal.system.messageRequests.claimMessageRequest,
		{
			threadId,
			key: idempotencyKey,
			contactSessionId: session._id,
		},
	);
	if (claim.status === "duplicate") return null;
	const claimToken = claim.claimToken;

	if (claim.staleOrder !== undefined) {
		await supportAgent.deleteMessageRange(ctx, {
			threadId,
			startOrder: claim.staleOrder,
			endOrder: claim.staleOrder + 1,
		});
	}

	const previousLastMessage = conversation.lastMessage;
	const agent =
		conversation.status === "unresolved"
			? await createSupportAgent(
					ctx,
					organizationId,
					detectLanguage(args.text).language,
				)
			: null;

	let promptOrder: number | undefined;
	let promptCreatedAt: number | undefined;
	let promptMessageId: string | undefined;
	let answered = false;
	let answeredDocuments: string[] = [];
	let replyText: string | undefined;

	try {
		const { messageId, message } = await saveMessage(ctx, components.agent, {
			threadId,
			message: { role: "user", content: args.text },
		});
		promptOrder = message.order;
		promptCreatedAt = message._creationTime;
		promptMessageId = messageId;

		await ctx.runMutation(
			internal.system.messageRequests.attachMessageRequestOrder,
			{
				threadId,
				key: idempotencyKey,
				order: message.order,
				claimToken,
			},
		);

		await ctx.runMutation(internal.system.conversations.updateLastMessage, {
			conversationId,
			text: args.text,
			role: "user",
			at: promptCreatedAt,
		});

		if (agent) {
			const result = await agent.generateText(
				ctx,
				{ threadId },
				{
					promptMessageId: messageId,
					tools: {
						escalateConversationTool: escalateConversation,
						resolveConversationTool: resolveConversation,
						searchTool: search,
					},
				},
			);

			const lastOutput = result.savedMessages
				?.filter((msg) => (msg.text ?? "").trim().length > 0)
				.at(-1);

			if (lastOutput) {
				await finalizeGroundedAnswer(
					ctx,
					conversationId,
					lastOutput,
					result.savedMessages ?? [],
				);
				answered = true;
				answeredDocuments = extractCitationsFromMessages(
					result.savedMessages ?? [],
				).map((citation) => citation.title);
				replyText = lastOutput.text;
			}
		}
	} catch (error) {
		try {
			if (promptOrder !== undefined) {
				await supportAgent.deleteMessageRange(ctx, {
					threadId,
					startOrder: promptOrder,
					endOrder: promptOrder + 1,
				});
			}
			await ctx.runMutation(internal.system.conversations.restoreLastMessage, {
				conversationId,
				at: promptCreatedAt ?? 0,
				previous: previousLastMessage,
			});
		} catch (cleanupError) {
			console.error("Failed to roll back channel request", cleanupError);
		}
		await ctx.runMutation(internal.system.messageRequests.failMessageRequest, {
			threadId,
			key: idempotencyKey,
			claimToken,
			failure: {
				code: "ERROR",
				message: String(error),
			},
		});
		console.error("Channel processing failed", error);
		return null;
	}

	await ctx.runMutation(
		internal.system.messageRequests.completeMessageRequest,
		{
			threadId,
			key: idempotencyKey,
			claimToken,
		},
	);

	await emitMessageCreatedPairForConversation(ctx, conversation, {
		userText: args.text,
		userAt: promptCreatedAt ?? Date.now(),
		...(promptMessageId ? { userMessageId: promptMessageId } : {}),
		...(replyText === undefined
			? {}
			: {
					assistant: { _id: "", text: replyText, _creationTime: Date.now() },
				}),
	});

	try {
		await ctx.runMutation(internal.system.analytics.recordTurn, {
			organizationId,
			prompt: args.text,
			answered,
			documents: answeredDocuments,
		});
	} catch (error) {
		console.error("Failed to record analytics", error);
	}

	return { ...(replyText === undefined ? {} : { replyText }) };
};
