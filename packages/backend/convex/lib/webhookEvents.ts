import { type Value, v } from "convex/values";
import { internal } from "../_generated/api";
import type { ActionCtx, MutationCtx } from "../_generated/server";

export const WEBHOOK_EVENT_TYPES = [
	"conversation.created",
	"conversation.escalated",
	"conversation.resolved",
	"message.created",
	"rating.created",
	"handoff.created",
] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

export const webhookEventValidator = v.union(
	v.literal("conversation.created"),
	v.literal("conversation.escalated"),
	v.literal("conversation.resolved"),
	v.literal("message.created"),
	v.literal("rating.created"),
	v.literal("handoff.created"),
);

export type WebhookEvent = {
	id: string;
	type: WebhookEventType;
	organizationId: string;
	occurredAt: number;
	data: Record<string, Value>;
};

export const webhookEventPayloadValidator = v.object({
	id: v.string(),
	type: webhookEventValidator,
	organizationId: v.string(),
	occurredAt: v.number(),
	data: v.any(),
});

export const emitWebhookEvent = async (
	ctx: MutationCtx | ActionCtx,
	args: {
		organizationId: string;
		type: WebhookEventType;
		data: Record<string, Value>;
	},
): Promise<void> => {
	await ctx.scheduler.runAfter(0, internal.system.webhookEvents.emit, {
		organizationId: args.organizationId,
		type: args.type,
		data: args.data,
	});
};

export const emitMessageCreated = async (
	ctx: MutationCtx | ActionCtx,
	args: {
		organizationId: string;
		conversationId: string;
		threadId: string;
		role: string;
		text: string;
		at: number;
		messageId?: string;
		agentName?: string;
	},
): Promise<void> => {
	await emitWebhookEvent(ctx, {
		organizationId: args.organizationId,
		type: "message.created",
		data: {
			conversationId: args.conversationId,
			threadId: args.threadId,
			organizationId: args.organizationId,
			role: args.role,
			text: args.text,
			at: args.at,
			...(args.messageId === undefined ? {} : { messageId: args.messageId }),
			...(args.agentName === undefined ? {} : { agentName: args.agentName }),
		},
	});
};

export const emitMessageCreatedPairForConversation = async (
	ctx: MutationCtx | ActionCtx,
	conversation: { _id: string; threadId: string; organizationId: string },
	args: {
		userText: string;
		userAt: number;
		userMessageId?: string;
		assistant?: { _id?: string; text?: string; _creationTime?: number };
	},
): Promise<void> => {
	const base = {
		organizationId: conversation.organizationId,
		conversationId: conversation._id,
		threadId: conversation.threadId,
	};
	await emitMessageCreated(ctx, {
		...base,
		role: "user",
		text: args.userText,
		at: args.userAt,
		...(args.userMessageId === undefined
			? {}
			: { messageId: args.userMessageId }),
	});
	const assistant = args.assistant;
	if (assistant?.text !== undefined) {
		await emitMessageCreated(ctx, {
			...base,
			role: "assistant",
			text: assistant.text,
			at: assistant._creationTime ?? Date.now(),
			...(assistant._id === undefined ? {} : { messageId: assistant._id }),
		});
	}
};
