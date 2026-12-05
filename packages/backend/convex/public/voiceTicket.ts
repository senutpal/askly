import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { appError, ErrorCodes } from "../lib/errors";
import { consumeRateLimits, RATE_LIMITS } from "../lib/rateLimit";
import { uniqueDoc } from "../lib/uniqueDoc";
import { VOICE_CALL_TICKET_TTL_MS } from "../lib/voiceCallTicket";
import { requireContactSession } from "../lib/voiceMergeStore";

export const create = mutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		conversationId: v.optional(v.id("conversations")),
	},
	returns: v.object({
		ticket: v.string(),
		expiresAt: v.number(),
	}),
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);

		await consumeRateLimits(ctx, [
			{
				key: `voice:ticket:session:${session._id}`,
				rule: RATE_LIMITS.voiceTicketPerSession,
			},
			{
				key: `voice:ticket:org:${session.organizationId}`,
				rule: RATE_LIMITS.voiceTicketPerOrganization,
			},
		]);

		const widgetSettings = await uniqueDoc(
			ctx.db
				.query("widgetSettings")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", session.organizationId),
				),
		);
		const assistantId = widgetSettings?.vapiSettings.assistantId?.trim();
		if (!assistantId) {
			throw appError(ErrorCodes.BAD_REQUEST, "Voice is not configured");
		}

		if (args.conversationId) {
			const conversation = await ctx.db.get(args.conversationId);
			if (
				!conversation ||
				conversation.contactSessionId !== session._id ||
				conversation.organizationId !== session.organizationId
			) {
				throw appError(
					ErrorCodes.FORBIDDEN,
					"Conversation does not belong to this session",
				);
			}
			if (conversation.status === "resolved") {
				throw appError(ErrorCodes.BAD_REQUEST, "Conversation resolved");
			}
		}

		const now = Date.now();
		const ticket = crypto.randomUUID();
		const expiresAt = now + VOICE_CALL_TICKET_TTL_MS;
		await ctx.db.insert("voiceCallTickets", {
			ticket,
			contactSessionId: session._id,
			organizationId: session.organizationId,
			assistantId,
			...(args.conversationId ? { conversationId: args.conversationId } : {}),
			createdAt: now,
			expiresAt,
		});
		return { ticket, expiresAt };
	},
});
