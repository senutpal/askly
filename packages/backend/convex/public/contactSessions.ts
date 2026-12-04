import { v } from "convex/values";
import { internal } from "../_generated/api";
import { mutation, query } from "../_generated/server";
import { appError, ErrorCodes } from "../lib/errors";
import { limitContactSessionMetadata } from "../lib/piiLimits";
import { consumeRateLimit, RATE_LIMITS } from "../lib/rateLimit";
import { uniqueDoc } from "../lib/uniqueDoc";
import {
	contactSessionMetadataValidator,
	contactSessionValidationValidator,
} from "../lib/validators";
import { eraseContactSessionBatch } from "../system/voiceErasure";

const SESSION_DURATION = 24 * 60 * 60 * 1000;
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;

const privacyResultValidator = v.object({
	ok: v.boolean(),
	data: v.optional(v.string()),
});

export const create = mutation({
	args: {
		name: v.string(),
		email: v.string(),
		organizationId: v.string(),
		challengeToken: v.string(),
		metadata: v.optional(contactSessionMetadataValidator),
	},
	returns: v.id("contactSessions"),
	handler: async (ctx, args) => {
		const name = args.name.trim();
		if (!name) {
			throw appError(ErrorCodes.BAD_REQUEST, "Name is required");
		}
		if (name.length > MAX_NAME_LENGTH) {
			throw appError(ErrorCodes.BAD_REQUEST, "Name is too long");
		}

		const email = args.email.trim().toLowerCase();
		if (email.length > MAX_EMAIL_LENGTH) {
			throw appError(ErrorCodes.BAD_REQUEST, "Email is too long");
		}
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(email)) {
			throw appError(ErrorCodes.BAD_REQUEST, "Invalid email format");
		}

		const widgetSettings = await ctx.db
			.query("widgetSettings")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.first();

		if (!widgetSettings) {
			throw appError(ErrorCodes.NOT_FOUND, "Organization not found");
		}

		const challengeToken = args.challengeToken.trim();
		if (!challengeToken) {
			throw appError(ErrorCodes.BAD_REQUEST, "Challenge token is required");
		}

		const challenge = await uniqueDoc(
			ctx.db
				.query("widgetChallenges")
				.withIndex("by_token", (q) => q.eq("token", challengeToken)),
		);

		if (
			!challenge ||
			challenge.organizationId !== args.organizationId ||
			challenge.expiresAt <= Date.now()
		) {
			throw appError(ErrorCodes.UNAUTHORIZED, "Invalid or expired challenge");
		}

		await ctx.db.delete(challenge._id);

		await consumeRateLimit(
			ctx,
			`contact-session:org:${args.organizationId}`,
			RATE_LIMITS.contactSessionPerOrganization,
		);

		const now = Date.now();
		const expiresAt = now + SESSION_DURATION;

		const contactSessionId = await ctx.db.insert("contactSessions", {
			name,
			email,
			organizationId: args.organizationId,
			expiresAt,
			metadata: limitContactSessionMetadata(args.metadata),
		});

		return contactSessionId;
	},
});

export const validate = mutation({
	args: {
		contactSessionId: v.id("contactSessions"),
	},
	returns: contactSessionValidationValidator,
	handler: async (ctx, args) => {
		const contactSession = await ctx.db.get(args.contactSessionId);

		if (!contactSession) {
			return { valid: false, reason: "Contact session not found" };
		}

		if (contactSession.expiresAt < Date.now()) {
			return { valid: false, reason: "Contact session expired" };
		}

		return {
			valid: true,
			contactSession: {
				_id: contactSession._id,
				organizationId: contactSession.organizationId,
				expiresAt: contactSession.expiresAt,
			},
		};
	},
});

export const exportData = query({
	args: {
		contactSessionId: v.id("contactSessions"),
	},
	returns: privacyResultValidator,
	handler: async (ctx, args) => {
		const session = await ctx.db.get(args.contactSessionId);
		if (!session) {
			return { ok: true };
		}

		const conversations = await ctx.db
			.query("conversations")
			.withIndex("by_contact_session_id", (q) =>
				q.eq("contactSessionId", session._id),
			)
			.collect();

		return {
			ok: true,
			data: JSON.stringify({
				name: session.name,
				email: session.email,
				createdAt: session._creationTime,
				metadata: session.metadata,
				conversations: conversations.map((conversation) => ({
					id: conversation._id,
					status: conversation.status,
					createdAt: conversation._creationTime,
					lastMessage: conversation.lastMessage,
				})),
			}),
		};
	},
});

export const requestErasure = mutation({
	args: {
		contactSessionId: v.id("contactSessions"),
	},
	returns: v.object({ ok: v.boolean() }),
	handler: async (ctx, args) => {
		const session = await ctx.db.get(args.contactSessionId);
		if (session) {
			const progress = await eraseContactSessionBatch(ctx, session._id);
			if (!progress.done) {
				await ctx.scheduler.runAfter(
					0,
					internal.system.voiceErasure.eraseContactSessionData,
					{ contactSessionId: session._id },
				);
			}
		}

		return { ok: true };
	},
});
