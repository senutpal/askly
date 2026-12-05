import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import { ErrorCodes } from "../lib/errors";
import { authedMutation, authedQuery } from "../lib/functions";
import { handoffPacketValidator } from "../lib/handoffPacketValidators";
import { requireDepartmentAccess } from "../lib/rbac";
import { uniqueDoc } from "../lib/uniqueDoc";

export const getForConversation = authedQuery({
	args: { conversationId: v.id("conversations") },
	returns: v.union(handoffPacketValidator, v.null()),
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
				message: "Conversation does not belong to your organization",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		const packet = await uniqueDoc(
			ctx.db
				.query("handoffPackets")
				.withIndex("by_conversation_id", (q) =>
					q.eq("conversationId", args.conversationId),
				),
		);
		if (!packet || packet.organizationId !== ctx.orgId) return null;
		return packet;
	},
});

export const updateDraft = authedMutation({
	args: {
		conversationId: v.id("conversations"),
		draftReply: v.string(),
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
				message: "Conversation does not belong to your organization",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		const packet = await uniqueDoc(
			ctx.db
				.query("handoffPackets")
				.withIndex("by_conversation_id", (q) =>
					q.eq("conversationId", args.conversationId),
				),
		);
		if (!packet) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Handoff packet not found",
			});
		}

		await ctx.db.patch(packet._id, {
			draftReply: args.draftReply,
			draftEdited: true,
			updatedAt: Date.now(),
		});
		return null;
	},
});

export const regenerate = authedMutation({
	args: { conversationId: v.id("conversations") },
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
				message: "Conversation does not belong to your organization",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		await ctx.scheduler.runAfter(0, internal.system.handoffPackets.generate, {
			threadId: conversation.threadId,
			force: true,
		});
		return null;
	},
});
