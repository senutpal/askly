import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";
import {
	type WebhookEvent,
	type WebhookEventType,
	webhookEventValidator,
} from "../lib/webhookEvents";

const matchesEvents = (
	events: WebhookEventType[],
	type: WebhookEventType,
): boolean => events.length === 0 || events.includes(type);

export const emit = internalMutation({
	args: {
		organizationId: v.string(),
		type: webhookEventValidator,
		data: v.any(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const all = await ctx.db
			.query("webhookEndpoints")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.collect();
		const endpoints = all.filter((endpoint) => endpoint.active);

		const event: WebhookEvent = {
			id: crypto.randomUUID(),
			type: args.type,
			organizationId: args.organizationId,
			occurredAt: Date.now(),
			data: args.data ?? {},
		};

		for (const endpoint of endpoints) {
			if (!matchesEvents(endpoint.events, args.type)) continue;
			await ctx.scheduler.runAfter(
				0,
				internal.system.webhookDelivery.deliverOne,
				{ endpointId: endpoint._id, event, attempt: 0 },
			);
		}

		return null;
	},
});
