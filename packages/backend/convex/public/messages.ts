import { type MessageDoc, saveMessage } from "@convex-dev/agent";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { components, internal } from "../_generated/api";
import { action, query } from "../_generated/server";
import { chatFailureError } from "../lib/aiErrors";
import {
	extractCitationsFromMessages,
	finalizeGroundedAnswer,
} from "../lib/answerCitations";
import { ErrorCodes } from "../lib/errors";
import { detectLanguage } from "../lib/languageDetection";
import { markComplete, recordFailure } from "../lib/messageRequestLifecycle";
import { pedagogyValidator } from "../lib/pedagogy";
import { RATE_LIMITS } from "../lib/rateLimit";
import { uniqueDoc } from "../lib/uniqueDoc";
import { messagePaginationValidator } from "../lib/validators";
import { emitMessageCreatedPairForConversation } from "../lib/webhookEvents";
import {
	createSupportAgent,
	supportAgent,
} from "../system/ai/agents/supportAgent";
import { escalateConversation } from "../system/ai/tools/escalateConversation";
import { resolveConversation } from "../system/ai/tools/resolveConversation";
import { search } from "../system/ai/tools/search";
export const create = action({
	args: {
		prompt: v.string(),
		threadId: v.string(),
		contactSessionId: v.id("contactSessions"),
		idempotencyKey: v.optional(v.string()),
		pedagogy: v.optional(pedagogyValidator),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const contactSession = await ctx.runQuery(
			internal.system.contactSessions.getOne,
			{
				contactSessionId: args.contactSessionId,
			},
		);
		if (!contactSession || contactSession.expiresAt < Date.now()) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Invalid Session",
			});
		}
		const conversation = await ctx.runQuery(
			internal.system.conversations.getByThreadId,
			{
				threadId: args.threadId,
			},
		);
		if (!conversation) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Conversation not found",
			});
		}
		if (conversation.contactSessionId !== contactSession._id) {
			throw new ConvexError({
				code: ErrorCodes.FORBIDDEN,
				message: "Conversation does not belong to this session",
			});
		}
		if (conversation.organizationId !== contactSession.organizationId) {
			throw new ConvexError({
				code: ErrorCodes.FORBIDDEN,
				message: "Conversation organization does not match this session",
			});
		}
		if (conversation.status === "resolved") {
			throw new ConvexError({
				code: ErrorCodes.BAD_REQUEST,
				message: "Conversation resolved",
			});
		}
		if (args.prompt.length > 4000) {
			throw new ConvexError({
				code: ErrorCodes.BAD_REQUEST,
				message: "Message is too long",
			});
		}
		const previousLastMessage = conversation.lastMessage;
		await ctx.runMutation(internal.system.rateLimit.consumeMany, {
			buckets: [
				{
					key: `message:session:${contactSession._id}`,
					...RATE_LIMITS.messagePerSession,
				},
				{
					key: `message:org:${conversation.organizationId}`,
					...RATE_LIMITS.messagePerOrganization,
				},
			],
		});
		await ctx.runMutation(internal.system.rateLimit.consumeRolling, {
			key: `rolling:message:org:${conversation.organizationId}`,
			...RATE_LIMITS.rollingMessagePerOrganization,
		});
		const agent =
			conversation.status === "unresolved"
				? await createSupportAgent(
						ctx,
						conversation.organizationId,
						detectLanguage(args.prompt).language,
						args.pedagogy,
					)
				: null;
		const idempotencyKey = args.idempotencyKey;
		if (idempotencyKey) {
			const claim = await ctx.runMutation(
				internal.system.conversations.claimMessageRequest,
				{
					threadId: args.threadId,
					key: idempotencyKey,
					contactSessionId: contactSession._id,
				},
			);
			if (claim.status === "duplicate") return null;
			if (claim.staleOrder !== undefined) {
				await supportAgent.deleteMessageRange(ctx, {
					threadId: args.threadId,
					startOrder: claim.staleOrder,
					endOrder: claim.staleOrder + 1,
				});
			}
		}
		try {
			await ctx.runMutation(internal.system.rateLimit.consumeMany, {
				buckets: [
					{
						key: `message:session:${contactSession._id}`,
						...RATE_LIMITS.messagePerSession,
					},
					{
						key: `message:org:${conversation.organizationId}`,
						...RATE_LIMITS.messagePerOrganization,
					},
				],
			});
		} catch (error) {
			await recordFailure(ctx, args.threadId, idempotencyKey, error);
			throw error;
		}
		let promptOrder: number | undefined;
		let promptCreatedAt: number | undefined;
		let answeredDocuments: string[] = [];
		let assistantEvent: MessageDoc | undefined;
		try {
			const { messageId, message } = await saveMessage(ctx, components.agent, {
				threadId: args.threadId,
				message: { role: "user", content: args.prompt },
			});
			promptOrder = message.order;
			promptCreatedAt = message._creationTime;
			if (idempotencyKey) {
				await ctx.runMutation(
					internal.system.conversations.attachMessageRequestOrder,
					{
						threadId: args.threadId,
						key: idempotencyKey,
						order: message.order,
					},
				);
			}
			await ctx.runMutation(internal.system.conversations.updateLastMessage, {
				conversationId: conversation._id,
				text: args.prompt,
				role: "user",
				at: promptCreatedAt,
			});
			if (
				agent &&
				(
					await ctx.runQuery(internal.system.conversations.getByThreadId, {
						threadId: args.threadId,
					})
				)?.status === "unresolved"
			) {
				const result = await agent.generateText(
					ctx,
					{
						threadId: args.threadId,
					},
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
					?.filter((message) => (message.text ?? "").trim().length > 0)
					.at(-1);
				if (lastOutput) {
					await finalizeGroundedAnswer(
						ctx,
						conversation._id,
						lastOutput,
						result.savedMessages ?? [],
					);
					answeredDocuments = extractCitationsFromMessages(
						result.savedMessages ?? [],
					).map((citation) => citation.title);
					assistantEvent = lastOutput;
				}
			}
		} catch (error) {
			try {
				if (promptOrder !== undefined) {
					await supportAgent.deleteMessageRange(ctx, {
						threadId: args.threadId,
						startOrder: promptOrder,
						endOrder: promptOrder + 1,
					});
				}
				await ctx.runMutation(
					internal.system.conversations.restoreLastMessage,
					{
						conversationId: conversation._id,
						at: promptCreatedAt ?? 0,
						previous: previousLastMessage,
					},
				);
			} catch (cleanupError) {
				console.error("Failed to roll back chat request", cleanupError);
			}
			await recordFailure(ctx, args.threadId, idempotencyKey, error);
			throw chatFailureError(error);
		}

		await markComplete(ctx, args.threadId, idempotencyKey);

		await emitMessageCreatedPairForConversation(ctx, conversation, {
			userText: args.prompt,
			userAt: promptCreatedAt ?? Date.now(),
			...(assistantEvent ? { assistant: assistantEvent } : {}),
		});

		try {
			await ctx.runMutation(internal.system.analytics.recordTurn, {
				organizationId: conversation.organizationId,
				prompt: args.prompt,
				answered: assistantEvent !== undefined,
				documents: answeredDocuments,
			});
		} catch (error) {
			console.error("Failed to record analytics", error);
		}

		return null;
	},
});

export const getMany = query({
	args: {
		threadId: v.string(),
		paginationOpts: paginationOptsValidator,
		contactSessionId: v.id("contactSessions"),
	},
	returns: messagePaginationValidator,
	handler: async (ctx, args) => {
		const contactSession = await ctx.db.get(args.contactSessionId);
		if (!contactSession || contactSession.expiresAt < Date.now()) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Invalid Session",
			});
		}
		const conversation = await uniqueDoc(
			ctx.db
				.query("conversations")
				.withIndex("by_thread_id", (q) => q.eq("threadId", args.threadId)),
		);
		if (
			!conversation ||
			conversation.contactSessionId !== args.contactSessionId
		) {
			throw new ConvexError({
				code: ErrorCodes.FORBIDDEN,
				message: "Conversation not found for this session",
			});
		}
		if (conversation.organizationId !== contactSession.organizationId) {
			throw new ConvexError({
				code: ErrorCodes.FORBIDDEN,
				message: "Conversation organization does not match this session",
			});
		}
		return await supportAgent.listMessages(ctx, {
			threadId: args.threadId,
			paginationOpts: args.paginationOpts,
		});
	},
});
