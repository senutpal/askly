import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { action } from "../_generated/server";
import { ErrorCodes } from "../lib/errors";
import {
	isVapiCredentials,
	type VapiCredentials,
	vapiSecretsValidator,
} from "../lib/validators";

export const getVapiSecrets = action({
	args: {
		contactSessionId: v.id("contactSessions"),
	},
	returns: vapiSecretsValidator,
	handler: async (ctx, args): Promise<{ publicApiKey: string }> => {
		const contactSession: Doc<"contactSessions"> | null = await ctx.runQuery(
			internal.system.contactSessions.getOne,
			{ contactSessionId: args.contactSessionId },
		);

		if (!contactSession || contactSession.expiresAt < Date.now()) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Invalid Session",
			});
		}

		const organizationId = contactSession.organizationId;

		const secret = (await ctx.runAction(
			internal.system.secrets.getByOrganizationIdAndService,
			{
				organizationId,
				service: "vapi",
			},
		)) as string | VapiCredentials;

		if (!isVapiCredentials(secret)) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Credentials incomplete. Please reconnect your Vapi account",
			});
		}

		return {
			publicApiKey: secret.publicApiKey,
		};
	},
});
