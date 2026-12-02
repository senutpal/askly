import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import type { InstagramCredentials } from "../lib/instagramValidators";
import {
	processChannelInbound,
	resolveChannelOrganization,
} from "./channelInbound";

export const processInbound = internalAction({
	args: {
		accountId: v.string(),
		from: v.string(),
		text: v.string(),
		messageId: v.string(),
		profileName: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const resolution = await resolveChannelOrganization(ctx, {
			service: "instagram",
			matchKey: "accountId",
			matchValue: args.accountId,
		});

		const organizationId = resolution?.organizationId ?? null;
		const accessToken =
			(resolution?.secret as InstagramCredentials | undefined)?.accessToken ??
			null;

		if (!organizationId || !accessToken) {
			console.error("Instagram organization not found for", args.accountId);
			return null;
		}

		const result = await processChannelInbound(ctx, {
			organizationId,
			email: `${args.from}@instagram.invalid`,
			name: args.profileName?.trim() || args.from,
			text: args.text,
			idempotencyKey: `instagram:${args.messageId}`,
		});

		const replyText = result?.replyText;

		if (replyText) {
			try {
				await fetch("https://graph.facebook.com/v19.0/me/messages", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${accessToken}`,
					},
					body: JSON.stringify({
						recipient: { id: args.from },
						message: { text: replyText },
					}),
				});
			} catch (error) {
				console.error("Failed to send Instagram reply", error);
			}
		}

		return null;
	},
});
