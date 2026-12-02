"use node";

import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import { appError, ErrorCodes } from "../lib/errors";
import { isInstagramCredentials } from "../lib/instagramValidators";
import {
	isVapiCredentials,
	pluginServiceValidator,
	secretValidator,
} from "../lib/validators";
import { isWhatsAppCredentials } from "../lib/whatsappValidators";
import { decrypt, encrypt } from "../userApiKeys/helpers";

export const upsert = internalAction({
	args: {
		organizationId: v.string(),
		service: pluginServiceValidator,
		text: secretValidator,
	},
	returns: v.object({
		status: v.string(),
	}),
	handler: async (ctx, args) => {
		const textToEncrypt =
			typeof args.text === "string" ? args.text : JSON.stringify(args.text);

		const { content, iv, authTag, keyVersion } = encrypt(textToEncrypt);
		await ctx.runMutation(internal.system.plugins.upsert, {
			service: args.service,
			secretContent: content,
			iv,
			authTag,
			keyVersion,
			organizationId: args.organizationId,
		});
		return { status: "success" };
	},
});

export const getByOrganizationIdAndService = internalAction({
	args: {
		organizationId: v.string(),
		service: pluginServiceValidator,
	},
	returns: secretValidator,
	handler: async (ctx, args) => {
		const encrypted = await ctx.runQuery(
			internal.system.plugins.getByOrganizationIdAndService,
			{
				service: args.service,
				organizationId: args.organizationId,
			},
		);
		if (!encrypted) {
			throw appError(ErrorCodes.NOT_FOUND, "Plugin not found");
		}
		const { secretContent, iv, authTag, keyVersion } = encrypted;

		const decrypted = decrypt(iv, secretContent, authTag, keyVersion);

		try {
			const parsed: unknown = JSON.parse(decrypted);

			if (typeof parsed === "string") {
				return parsed;
			}

			if (isVapiCredentials(parsed)) {
				return {
					privateApiKey: parsed.privateApiKey,
					publicApiKey: parsed.publicApiKey,
				};
			}

			if (isWhatsAppCredentials(parsed)) {
				return {
					accessToken: parsed.accessToken,
					phoneNumberId: parsed.phoneNumberId,
				};
			}

			if (isInstagramCredentials(parsed)) {
				return {
					accessToken: parsed.accessToken,
					accountId: parsed.accountId,
				};
			}

			return decrypted;
		} catch {
			return decrypted;
		}
	},
});
