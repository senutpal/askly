import { saveMessage } from "@convex-dev/agent";
import { v } from "convex/values";
import { components, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { internalAction } from "../_generated/server";
import {
	extractCitationsFromMessages,
	finalizeGroundedAnswer,
} from "../lib/answerCitations";
import { detectLanguage } from "../lib/languageDetection";
import { emitMessageCreatedPairForConversation } from "../lib/webhookEvents";
import { createSupportAgent, supportAgent } from "./ai/agents/supportAgent";
import { escalateConversation } from "./ai/tools/escalateConversation";
import { resolveConversation } from "./ai/tools/resolveConversation";
import { search } from "./ai/tools/search";

export const processInbound = internalAction({
	args: {
		phoneNumberId: v.string(),
		from: v.string(),
		text: v.string(),
		messageId: v.string(),
		profileName: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const plugins = await ctx.runQuery(internal.system.plugins.listByService, {
			service: "whatsapp",
		});

		let organizationId: string | null = null;
		let accessToken: string | null = null;
		for (const plugin of plugins) {
			try {
				const secret = await ctx.runAction(
					internal.system.secrets.getByOrganizationIdAndService,
					{
						organizationId: plugin.organizationId,
						service: "whatsapp",
					},
				);
				if (
					secret &&
					typeof secret === "object" &&
					"phoneNumberId" in secret &&
					secret.phoneNumberId === args.phoneNumberId
				) {
					organizationId = plugin.organizationId;
					accessToken = (secret as { accessToken: string }).accessToken;
					break;
				}
			} catch {
				void 0;
			}
		}

		if (!organizationId || !accessToken) {
			console.error("WhatsApp organization not found for", args.phoneNumberId);
			return null;
		}

		const email = `${args.from}@whatsapp.invalid`;
		const name = args.profileName?.trim() || args.from;

		let session = await ctx.runQuery(
			internal.system.contactSessions.findByOrganizationAndEmail,
			{ organizationId, email },
		);
		if (!session) {
			const sessionId = await ctx.runMutation(
				internal.system.contactSessions.createForChannel,
				{ organizationId, name, email },
			);
			session = await ctx.runQuery(internal.system.contactSessions.getOne, {
				contactSessionId: sessionId,
			});
		}
		if (!session) return null;

		let conversation = await ctx.runQuery(
			internal.system.whatsappConversations.getLatestByContactSession,
			{ contactSessionId: session._id },
		);
		let conversationId: Id<"conversations">;
		if (conversation && conversation.status !== "resolved") {
			conversationId = conversation._id;
		} else {
			conversationId = await ctx.runMutation(
				internal.system.whatsappConversations.createForChannel,
				{
					contactSessionId: session._id,
					organizationId,
				},
			);
		}

		const fetchedConversation = await ctx.runQuery(
			internal.system.whatsappConversations.getById,
			{ conversationId },
		);
		if (!fetchedConversation) return null;
		conversation = fetchedConversation;

		const threadId = conversation.threadId;
		const idempotencyKey = `whatsapp:${args.messageId}`;

		const claim = await ctx.runMutation(
			internal.system.conversations.claimMessageRequest,
			{
				threadId,
				key: idempotencyKey,
				contactSessionId: session._id,
			},
		);
		if (claim.status === "duplicate") return null;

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
				internal.system.conversations.attachMessageRequestOrder,
				{ threadId, key: idempotencyKey, order: message.order },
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
				await ctx.runMutation(
					internal.system.conversations.restoreLastMessage,
					{
						conversationId,
						at: promptCreatedAt ?? 0,
						previous: previousLastMessage,
					},
				);
			} catch (cleanupError) {
				console.error("Failed to roll back WhatsApp request", cleanupError);
			}
			await ctx.runMutation(internal.system.conversations.failMessageRequest, {
				threadId,
				key: idempotencyKey,
				failure: {
					code: "ERROR",
					message: String(error),
				},
			});
			console.error("WhatsApp processing failed", error);
			return null;
		}

		await ctx.runMutation(
			internal.system.conversations.completeMessageRequest,
			{ threadId, key: idempotencyKey },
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

		if (replyText) {
			try {
				await fetch(
					`https://graph.facebook.com/v19.0/${args.phoneNumberId}/messages`,
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Authorization: `Bearer ${accessToken}`,
						},
						body: JSON.stringify({
							messaging_product: "whatsapp",
							to: args.from,
							type: "text",
							text: { body: replyText },
						}),
					},
				);
			} catch (error) {
				console.error("Failed to send WhatsApp reply", error);
			}
		}

		return null;
	},
});
