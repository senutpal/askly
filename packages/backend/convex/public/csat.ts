import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireCsatSessionConversation } from "../lib/csatAccess";
import { listCsatRatings, upsertCsatRating } from "../lib/csatStore";
import {
	CSAT_ANSWER_TARGET_MAX,
	CSAT_HANDOFF_TARGET,
	csatAnswerValueValidator,
	csatHandoffValueValidator,
	csatVisitorValidator,
} from "../lib/csatValidators";
import { ErrorCodes } from "../lib/errors";
import { emitWebhookEvent } from "../lib/webhookEvents";

export const rateAnswer = mutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		conversationId: v.id("conversations"),
		answerId: v.string(),
		value: csatAnswerValueValidator,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { session } = await requireCsatSessionConversation(ctx, args);
		if (
			args.answerId.length === 0 ||
			args.answerId.length > CSAT_ANSWER_TARGET_MAX
		) {
			throw new ConvexError({
				code: ErrorCodes.BAD_REQUEST,
				message: "Invalid answer reference",
			});
		}

		const ratingId = await upsertCsatRating(ctx, {
			organizationId: session.organizationId,
			contactSessionId: session._id,
			conversationId: args.conversationId,
			kind: "answer",
			target: args.answerId,
			value: args.value,
		});
		if (ratingId !== null) {
			await emitWebhookEvent(ctx, {
				organizationId: session.organizationId,
				type: "rating.created",
				data: {
					organizationId: session.organizationId,
					conversationId: args.conversationId,
					contactSessionId: session._id,
					kind: "answer",
					target: args.answerId,
					value: args.value,
				},
			});
		}
		return null;
	},
});

export const rateHandoff = mutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		conversationId: v.id("conversations"),
		value: csatHandoffValueValidator,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { session, conversation } = await requireCsatSessionConversation(
			ctx,
			args,
		);
		if (conversation.status !== "resolved" || !conversation.handoffAt) {
			throw new ConvexError({
				code: ErrorCodes.BAD_REQUEST,
				message: "Handoff rating is only available after a human handoff",
			});
		}

		const ratingId = await upsertCsatRating(ctx, {
			organizationId: session.organizationId,
			contactSessionId: session._id,
			conversationId: args.conversationId,
			kind: "handoff",
			target: CSAT_HANDOFF_TARGET,
			value: args.value,
		});
		if (ratingId !== null) {
			await emitWebhookEvent(ctx, {
				organizationId: session.organizationId,
				type: "rating.created",
				data: {
					organizationId: session.organizationId,
					conversationId: args.conversationId,
					contactSessionId: session._id,
					kind: "handoff",
					target: CSAT_HANDOFF_TARGET,
					value: args.value,
				},
			});
		}
		return null;
	},
});

export const getForConversation = query({
	args: {
		contactSessionId: v.id("contactSessions"),
		conversationId: v.id("conversations"),
	},
	returns: csatVisitorValidator,
	handler: async (ctx, args) => {
		const { session } = await requireCsatSessionConversation(ctx, args);
		const ratings = await listCsatRatings(ctx, {
			organizationId: session.organizationId,
			conversationId: args.conversationId,
			contactSessionId: session._id,
		});

		const answers = ratings
			.filter(
				(rating): rating is typeof rating & { value: "up" | "down" } =>
					rating.kind === "answer",
			)
			.map((rating) => ({ answerId: rating.target, value: rating.value }));
		const handoff = ratings.find((rating) => rating.kind === "handoff");

		return {
			answers,
			handoff:
				handoff && typeof handoff.value === "number" ? handoff.value : null,
		};
	},
});
