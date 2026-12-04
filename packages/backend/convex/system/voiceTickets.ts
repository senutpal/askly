import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { resolveVoiceCallTicket } from "../lib/voiceCallTicket";

export const resolve = internalQuery({
	args: {
		ticket: v.string(),
		contactSessionId: v.id("contactSessions"),
		allowExpired: v.optional(v.boolean()),
	},
	returns: v.union(
		v.object({
			ticket: v.string(),
			organizationId: v.string(),
			assistantId: v.string(),
			conversationId: v.optional(v.id("conversations")),
			callId: v.optional(v.string()),
			createdAt: v.number(),
			expiresAt: v.number(),
		}),
		v.null(),
	),
	handler: async (ctx, args) => {
		const ticket = await resolveVoiceCallTicket(ctx, args, {
			allowExpired: args.allowExpired ?? false,
		});
		if (!ticket) return null;
		return {
			ticket: ticket.ticket,
			organizationId: ticket.organizationId,
			assistantId: ticket.assistantId,
			...(ticket.conversationId
				? { conversationId: ticket.conversationId }
				: {}),
			...(ticket.callId ? { callId: ticket.callId } : {}),
			createdAt: ticket.createdAt,
			expiresAt: ticket.expiresAt,
		};
	},
});
