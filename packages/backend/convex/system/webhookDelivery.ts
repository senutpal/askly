"use node";

import crypto from "node:crypto";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import { assertPublicRequestUrl } from "../lib/publicUrl";
import { webhookEventPayloadValidator } from "../lib/webhookEvents";
import { decrypt } from "../userApiKeys/helpers";

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [1_000, 5_000];
const REQUEST_TIMEOUT_MS = 10_000;
const SIGNATURE_HEADER = "X-Askly-Signature";
const TIMESTAMP_HEADER = "X-Askly-Timestamp";
const EVENT_HEADER = "X-Askly-Event";
const EVENT_ID_HEADER = "X-Askly-Event-Id";
const ORGANIZATION_HEADER = "X-Askly-Organization-Id";
const DELIVERY_ATTEMPT_HEADER = "X-Askly-Delivery-Attempt";

const retryDelay = (attempt: number): number =>
	RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)] ??
	RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1] ??
	5_000;

const signPayload = (secret: string, timestamp: string, body: string) =>
	crypto
		.createHmac("sha256", secret)
		.update(`${timestamp}.${body}`)
		.digest("hex");

export const deliverOne = internalAction({
	args: {
		endpointId: v.id("webhookEndpoints"),
		event: webhookEventPayloadValidator,
		attempt: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const endpoint = await ctx.runQuery(internal.system.webhookStore.getOne, {
			endpointId: args.endpointId,
		});
		if (!endpoint || !endpoint.active) return null;

		const body = JSON.stringify(args.event);
		const timestamp = Math.floor(Date.now() / 1000).toString();

		try {
			const secret = decrypt(
				endpoint.iv,
				endpoint.secretContent,
				endpoint.authTag,
				endpoint.keyVersion,
			);
			const signature = signPayload(secret, timestamp, body);

			await assertPublicRequestUrl(endpoint.url);

			const response = await fetch(endpoint.url, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					[SIGNATURE_HEADER]: `sha256=${signature}`,
					[TIMESTAMP_HEADER]: timestamp,
					[EVENT_HEADER]: args.event.type,
					[EVENT_ID_HEADER]: args.event.id,
					[ORGANIZATION_HEADER]: args.event.organizationId,
					[DELIVERY_ATTEMPT_HEADER]: String(args.attempt + 1),
				},
				body,
				signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
			});

			if (!response.ok) {
				throw new Error(`Webhook endpoint responded ${response.status}`);
			}
		} catch (error) {
			const attempt = args.attempt;
			if (attempt + 1 < MAX_ATTEMPTS) {
				await ctx.scheduler.runAfter(
					retryDelay(attempt),
					internal.system.webhookDelivery.deliverOne,
					{
						endpointId: args.endpointId,
						event: args.event,
						attempt: attempt + 1,
					},
				);
			} else {
				console.error(
					"Webhook delivery failed after retries",
					args.event.type,
					endpoint.url,
					error,
				);
			}
		}

		return null;
	},
});
