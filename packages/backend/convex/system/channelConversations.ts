import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { recordAnalyticsConversation } from "../lib/analyticsStore";
import { adjustConversationStats } from "../lib/conversationStats";
import { conversationDocValidator } from "../lib/validators";
import { emitWebhookEvent } from "../lib/webhookEvents";
import { supportAgent } from "./ai/agents/supportAgent";

export const createForChannel = internalMutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		organizationId: v.string(),
	},
	returns: v.id("conversations"),
	handler: async (ctx, args) => {
		const { threadId } = await supportAgent.createThread(ctx, {
			userId: args.organizationId,
		});

		const conversationId = await ctx.db.insert("conversations", {
			contactSessionId: args.contactSessionId,
			status: "unresolved",
			organizationId: args.organizationId,
			threadId,
		});

		await adjustConversationStats(ctx, {
			organizationId: args.organizationId,
			to: "unresolved",
		});
		await recordAnalyticsConversation(ctx, args.organizationId, Date.now());

		await emitWebhookEvent(ctx, {
			organizationId: args.organizationId,
			type: "conversation.created",
			data: {
				conversationId,
				threadId,
				organizationId: args.organizationId,
				contactSessionId: args.contactSessionId,
				status: "unresolved",
			},
		});

		return conversationId;
	},
});

export const getById = internalQuery({
	args: {
		conversationId: v.id("conversations"),
	},
	returns: v.union(conversationDocValidator, v.null()),
	handler: async (ctx, args) => {
		return await ctx.db.get(args.conversationId);
	},
});

export const getLatestByContactSession = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
	},
	returns: v.union(conversationDocValidator, v.null()),
	handler: async (ctx, args) => {
		const rows = await ctx.db
			.query("conversations")
			.withIndex("by_contact_session_id", (q) =>
				q.eq("contactSessionId", args.contactSessionId),
			)
			.order("desc")
			.take(1);
		return rows[0] ?? null;
	},
});
