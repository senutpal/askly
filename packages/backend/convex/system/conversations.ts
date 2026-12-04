import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, internalQuery } from "../_generated/server";
import { adjustConversationStats } from "../lib/conversationStats";
import { ErrorCodes } from "../lib/errors";
import { uniqueDoc } from "../lib/uniqueDoc";
import {
	conversationDocValidator,
	lastMessageRoleValidator,
	lastMessageValidator,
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

		await ctx.scheduler.runAfter(0, internal.system.handoffPackets.generate, {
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

const conversationEventData = (
	conversation: Doc<"conversations">,
	status: string,
) => ({
	conversationId: conversation._id,
	threadId: conversation.threadId,
	organizationId: conversation.organizationId,
	contactSessionId: conversation.contactSessionId,
	status,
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
