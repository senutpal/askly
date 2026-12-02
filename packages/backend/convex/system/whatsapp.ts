import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import type { WhatsAppCredentials } from "../lib/whatsappValidators";
import {
	processChannelInbound,
	resolveChannelOrganization,
} from "./channelInbound";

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
		const resolution = await resolveChannelOrganization(ctx, {
			service: "whatsapp",
			matchKey: "phoneNumberId",
			matchValue: args.phoneNumberId,
		});

		const organizationId = resolution?.organizationId ?? null;
		const accessToken =
			(resolution?.secret as WhatsAppCredentials | undefined)?.accessToken ??
			null;

		if (!organizationId || !accessToken) {
			console.error("WhatsApp organization not found for", args.phoneNumberId);
			return null;
		}

		const result = await processChannelInbound(ctx, {
			organizationId,
			email: `${args.from}@whatsapp.invalid`,
			name: args.profileName?.trim() || args.from,
			text: args.text,
			idempotencyKey: `whatsapp:${args.messageId}`,
		});

		const replyText = result?.replyText;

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
