import { saveMessage } from "@convex-dev/agent";
import { generateText } from "ai";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { components, internal } from "../_generated/api";
import { auditActorFromIdentity } from "../lib/audit";
import { adjustConversationStats } from "../lib/conversationStats";
import { appError, ErrorCodes } from "../lib/errors";
import { authedAction, authedMutation, authedQuery } from "../lib/functions";
import {
	buildCorrectedContent,
	messagePlainText,
} from "../lib/messageCorrection";
import { requireDepartmentAccess } from "../lib/rbac";
import { uniqueDoc } from "../lib/uniqueDoc";
import { messagePaginationValidator } from "../lib/validators";
import { emitWebhookEvent } from "../lib/webhookEvents";
import { supportAgent } from "../system/ai/agents/supportAgent";
import { getOrganizationLanguageModel } from "../system/ai/config";
import { OPERATOR_MESSAGE_ENHANCEMENT_PROMPT } from "../system/ai/constants";
import { record } from "../system/audit";

export const enhanceResponse = authedAction({
	args: { prompt: v.string() },
	returns: v.string(),
	handler: async (ctx, args) => {
		const { model } = await getOrganizationLanguageModel(ctx, ctx.orgId);

		const response = await generateText({
			model,
			messages: [
				{
					role: "system",
					content: OPERATOR_MESSAGE_ENHANCEMENT_PROMPT,
				},
				{
					role: "user",
					content: args.prompt,
				},
			],
		});

		return response.text;
	},
});

export const create = authedMutation({
	args: {
		prompt: v.string(),
		conversationId: v.id("conversations"),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const conversation = await ctx.db.get(args.conversationId);

		if (!conversation) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Conversation not found",
			});
		}

		if (conversation.organizationId !== ctx.orgId) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Invalid Organization Id",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		if (conversation.status === "resolved") {
			throw new ConvexError({
				code: ErrorCodes.BAD_REQUEST,
				message: "Conversation resolved",
			});
		}

		const escalatedNow = conversation.status === "unresolved";
		if (escalatedNow) {
			await ctx.db.patch(args.conversationId, {
				status: "escalated",
				handoffAt: conversation.handoffAt ?? Date.now(),
			});
			await adjustConversationStats(ctx, {
				organizationId: ctx.orgId,
				from: "unresolved",
				to: "escalated",
			});
			await emitWebhookEvent(ctx, {
				organizationId: ctx.orgId,
				type: "conversation.escalated",
				data: {
					conversationId: conversation._id,
					threadId: conversation.threadId,
					organizationId: conversation.organizationId,
					contactSessionId: conversation.contactSessionId,
					status: "escalated",
				},
			});
		}

		const { message } = await saveMessage(ctx, components.agent, {
			threadId: conversation.threadId,
			agentName: ctx.identity.familyName,
			message: {
				role: "assistant",
				content: args.prompt,
			},
		});

		if (
			!conversation.lastMessage ||
			conversation.lastMessage.at <= message._creationTime
		) {
			await ctx.db.patch(args.conversationId, {
				lastMessage: {
					text: args.prompt,
					role: "assistant",
					at: message._creationTime,
					...(message.agentName ? { agentName: message.agentName } : {}),
				},
			});
		}

		await emitWebhookEvent(ctx, {
			organizationId: conversation.organizationId,
			type: "message.created",
			data: {
				conversationId: conversation._id,
				threadId: conversation.threadId,
				organizationId: conversation.organizationId,
				messageId: message._id,
				role: "assistant",
				text: args.prompt,
				at: message._creationTime,
				...(message.agentName ? { agentName: message.agentName } : {}),
			},
		});

		if (escalatedNow) {
			await ctx.scheduler.runAfter(0, internal.system.handoffPackets.generate, {
				threadId: conversation.threadId,
			});
		}

		return null;
	},
});

export const getMany = authedQuery({
	args: {
		threadId: v.string(),
		paginationOpts: paginationOptsValidator,
	},
	returns: messagePaginationValidator,
	handler: async (ctx, args) => {
		const conversation = await uniqueDoc(
			ctx.db
				.query("conversations")
				.withIndex("by_thread_id", (q) => q.eq("threadId", args.threadId)),
		);

		if (!conversation) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Conversation Not Found",
			});
		}

		if (conversation.organizationId !== ctx.orgId) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Invalid organization Id",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		return await supportAgent.listMessages(ctx, {
			threadId: args.threadId,
			paginationOpts: args.paginationOpts,
		});
	},
});

export const correctMessage = authedMutation({
	args: {
		conversationId: v.id("conversations"),
		messageId: v.string(),
		correctedText: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const conversation = await ctx.db.get(args.conversationId);
		if (!conversation)
			throw appError(ErrorCodes.NOT_FOUND, "Conversation not found");
		if (conversation.organizationId !== ctx.orgId) {
			throw appError(ErrorCodes.UNAUTHORIZED, "Invalid Organization Id");
		}
		requireDepartmentAccess(ctx, conversation.department ?? null);

		const correctedText = args.correctedText.trim();
		if (correctedText.length === 0) {
			throw appError(ErrorCodes.BAD_REQUEST, "Corrected text is required");
		}

		const [message] = await ctx.runQuery(
			components.agent.messages.getMessagesByIds,
			{ messageIds: [args.messageId] },
		);
		if (!message) throw appError(ErrorCodes.NOT_FOUND, "Message not found");
		if (message.message?.role !== "assistant") {
			throw appError(
				ErrorCodes.BAD_REQUEST,
				"Only assistant messages can be corrected",
			);
		}
		if (message.threadId !== conversation.threadId) {
			throw appError(
				ErrorCodes.BAD_REQUEST,
				"Message does not belong to this conversation",
			);
		}

		const beforeText = messagePlainText(message);
		if (correctedText === beforeText.trim()) {
			throw appError(ErrorCodes.BAD_REQUEST, "Corrected text is unchanged");
		}

		await ctx.runMutation(components.agent.messages.updateMessage, {
			messageId: args.messageId,
			patch: {
				message: {
					...message.message,
					role: "assistant",
					content: buildCorrectedContent(message, correctedText),
				} as never,
			},
		});

		const lastMessage = conversation.lastMessage;
		const isLastMessage =
			!!lastMessage &&
			lastMessage.at === message._creationTime &&
			lastMessage.role === "assistant";
		if (isLastMessage && lastMessage) {
			await ctx.db.patch(args.conversationId, {
				lastMessage: { ...lastMessage, text: correctedText },
			});
		}

		await record(ctx, {
			organizationId: ctx.orgId,
			action: "message.correction",
			actor: auditActorFromIdentity(ctx.identity),
			target: args.messageId,
			before: beforeText,
			after: correctedText,
			metadata: {
				conversationId: args.conversationId,
				threadId: conversation.threadId,
				messageId: args.messageId,
				role: message.message.role,
				...(message.agentName ? { agentName: message.agentName } : {}),
				lastMessageUpdated: isLastMessage,
			},
		});

		return null;
	},
});
