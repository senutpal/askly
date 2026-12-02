"use node";

import crypto from "node:crypto";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { internalAction } from "../_generated/server";
import { appError, ErrorCodes } from "../lib/errors";
import { assertPublicHttpUrl } from "../lib/publicUrl";
import { webhookEventValidator } from "../lib/webhookEvents";
import { encrypt } from "../userApiKeys/helpers";

const SECRET_BYTES = 24;

export const upsert = internalAction({
	args: {
		organizationId: v.string(),
		endpointId: v.optional(v.id("webhookEndpoints")),
		name: v.optional(v.string()),
		url: v.string(),
		secret: v.optional(v.string()),
		events: v.array(webhookEventValidator),
		active: v.boolean(),
	},
	returns: v.object({
		endpointId: v.id("webhookEndpoints"),
		generatedSecret: v.optional(v.string()),
	}),
	handler: async (
		ctx,
		args,
	): Promise<{
		endpointId: Id<"webhookEndpoints">;
		generatedSecret?: string;
	}> => {
		assertPublicHttpUrl(args.url);

		const now = Date.now();
		const name = args.name?.trim();
		const trimmedName = name && name.length > 0 ? name : undefined;

		if (args.endpointId === undefined) {
			const secret = args.secret?.trim() ? args.secret.trim() : null;
			const generated =
				secret ?? crypto.randomBytes(SECRET_BYTES).toString("hex");
			const { content, iv, authTag, keyVersion } = encrypt(generated);
			const endpointId = await ctx.runMutation(
				internal.system.webhookStore.insert,
				{
					organizationId: args.organizationId,
					...(trimmedName === undefined ? {} : { name: trimmedName }),
					url: args.url,
					secretContent: content,
					iv,
					authTag,
					keyVersion,
					events: args.events,
					active: args.active,
					createdAt: now,
					updatedAt: now,
				},
			);
			return {
				endpointId,
				...(secret ? {} : { generatedSecret: generated }),
			};
		}

		const endpointId: Id<"webhookEndpoints"> = args.endpointId;
		const existing = await ctx.runQuery(internal.system.webhookStore.getOne, {
			endpointId,
		});
		if (!existing || existing.organizationId !== args.organizationId) {
			throw appError(ErrorCodes.NOT_FOUND, "Webhook endpoint not found");
		}

		const rotate = args.secret?.trim() ? args.secret.trim() : null;
		const encrypted = rotate ? encrypt(rotate) : null;
		await ctx.runMutation(internal.system.webhookStore.patch, {
			endpointId,
			...(trimmedName === undefined ? {} : { name: trimmedName }),
			url: args.url,
			...(encrypted
				? {
						secretContent: encrypted.content,
						iv: encrypted.iv,
						authTag: encrypted.authTag,
						keyVersion: encrypted.keyVersion,
					}
				: {}),
			events: args.events,
			active: args.active,
			updatedAt: now,
		});
		return { endpointId };
	},
});
