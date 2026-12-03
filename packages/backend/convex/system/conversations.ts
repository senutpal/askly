import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import {
	internalMutation,
	internalQuery,
	type MutationCtx,
} from "../_generated/server";
import { adjustConversationStats } from "../lib/conversationStats";
import { ErrorCodes } from "../lib/errors";
import { uniqueDoc } from "../lib/uniqueDoc";
import {
	conversationDocValidator,
	lastMessageRoleValidator,
	lastMessageValidator,
	providerFailureValidator,
} from "../lib/validators";
import { emitWebhookEvent } from "../lib/webhookEvents";
export const escalate = internalMutation({
	args: {
		threadId: v.string(),
		department: v.optional(v.union(v.string(), v.null())),
	},
	returns: v.null(),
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

		if (
			conversation.status === "resolved" ||
			conversation.status === "escalated"
		)
			return null;

		await ctx.db.patch(conversation._id, {
			status: "escalated",
			handoffAt: conversation.handoffAt ?? Date.now(),
			...(args.department === undefined || args.department === null
				? {}
				: { department: args.department }),
		});
		await adjustConversationStats(ctx, {
			organizationId: conversation.organizationId,
			from: conversation.status,
			to: "escalated",
		});

		await emitWebhookEvent(ctx, {
			organizationId: conversation.organizationId,
			type: "conversation.escalated",
			data: conversationEventData(conversation, "escalated"),
		});

		await ctx.runMutation(internal.system.handoffPackets.generate, {
			threadId: args.threadId,
		});

		return null;
	},
});

export const resolve = internalMutation({
	args: {
		threadId: v.string(),
	},
	returns: v.null(),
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

		if (conversation.status === "resolved") return null;

		await ctx.db.patch(conversation._id, { status: "resolved" });
		await adjustConversationStats(ctx, {
			organizationId: conversation.organizationId,
			from: conversation.status,
			to: "resolved",
		});

		await emitWebhookEvent(ctx, {
			organizationId: conversation.organizationId,
			type: "conversation.resolved",
			data: conversationEventData(conversation, "resolved"),
		});

		return null;
	},
});

export const updateLastMessage = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		text: v.string(),
		role: lastMessageRoleValidator,
		at: v.number(),
		agentName: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const conversation = await ctx.db.get(args.conversationId);
		if (!conversation) return null;
		if (conversation.lastMessage && conversation.lastMessage.at > args.at) {
			return null;
		}

		await ctx.db.patch(args.conversationId, {
			lastMessage: {
				text: args.text,
				role: args.role,
				at: args.at,
				...(args.agentName ? { agentName: args.agentName } : {}),
			},
		});

		return null;
	},
});

export const getByThreadId = internalQuery({
	args: {
		threadId: v.string(),
	},
	returns: v.union(conversationDocValidator, v.null()),
	handler: async (ctx, args) => {
		return await uniqueDoc(
			ctx.db
				.query("conversations")
				.withIndex("by_thread_id", (q) => q.eq("threadId", args.threadId)),
		);
	},
});

const MESSAGE_REQUEST_STALE_MS = 60_000;

const conversationEventData = (
	conversation: {
		_id: string;
		threadId: string;
		organizationId: string;
		contactSessionId: string;
		status: string;
	},
	status: string,
) => ({
	conversationId: conversation._id,
	threadId: conversation.threadId,
	organizationId: conversation.organizationId,
	contactSessionId: conversation.contactSessionId,
	status,
});

const findMessageRequest = async (
	ctx: MutationCtx,
	threadId: string,
	key: string,
) =>
	await uniqueDoc(
		ctx.db
			.query("messageRequests")
			.withIndex("by_thread_and_key", (q) =>
				q.eq("threadId", threadId).eq("key", key),
			),
	);

export const claimMessageRequest = internalMutation({
	args: {
		threadId: v.string(),
		key: v.string(),
		contactSessionId: v.id("contactSessions"),
	},
	returns: v.union(
		v.object({ status: v.literal("duplicate") }),
		v.object({
			status: v.literal("claimed"),
			staleOrder: v.optional(v.number()),
		}),
	),
	handler: async (ctx, args) => {
		const existing = await findMessageRequest(ctx, args.threadId, args.key);

		if (existing) {
			if (existing.contactSessionId !== args.contactSessionId) {
				throw new ConvexError({
					code: ErrorCodes.FORBIDDEN,
					message: "Idempotency key belongs to another session",
				});
			}
			const stale = Date.now() - existing.claimedAt >= MESSAGE_REQUEST_STALE_MS;
			if (
				existing.status === "completed" ||
				(existing.status === "pending" && !stale)
			) {
				return { status: "duplicate" as const };
			}
			const staleOrder = stale ? existing.promptOrder : undefined;
			await ctx.db.patch(existing._id, {
				status: "pending",
				claimedAt: Date.now(),
				promptOrder: undefined,
				failure: undefined,
			});
			return {
				status: "claimed" as const,
				...(staleOrder === undefined ? {} : { staleOrder }),
			};
		}

		await ctx.db.insert("messageRequests", {
			threadId: args.threadId,
			key: args.key,
			contactSessionId: args.contactSessionId,
			status: "pending",
			claimedAt: Date.now(),
		});
		return { status: "claimed" as const };
	},
});

export const attachMessageRequestOrder = internalMutation({
	args: { threadId: v.string(), key: v.string(), order: v.number() },
	returns: v.null(),
	handler: async (ctx, args) => {
		const request = await findMessageRequest(ctx, args.threadId, args.key);
		if (request?.status === "pending") {
			await ctx.db.patch(request._id, { promptOrder: args.order });
		}
		return null;
	},
});

export const completeMessageRequest = internalMutation({
	args: { threadId: v.string(), key: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
		const request = await findMessageRequest(ctx, args.threadId, args.key);
		if (request?.status === "pending") {
			await ctx.db.patch(request._id, {
				status: "completed",
				failure: undefined,
			});
		}
		return null;
	},
});

export const failMessageRequest = internalMutation({
	args: {
		threadId: v.string(),
		key: v.string(),
		failure: providerFailureValidator,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const request = await findMessageRequest(ctx, args.threadId, args.key);
		if (request?.status === "pending") {
			await ctx.db.patch(request._id, {
				status: "failed",
				promptOrder: undefined,
				failure: args.failure,
			});
		}
		return null;
	},
});

export const restoreLastMessage = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		at: v.number(),
		previous: v.optional(lastMessageValidator),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const conversation = await ctx.db.get(args.conversationId);
		if (!conversation || conversation.lastMessage?.at !== args.at) {
			return null;
		}
		await ctx.db.patch(args.conversationId, { lastMessage: args.previous });
		return null;
	},
});
