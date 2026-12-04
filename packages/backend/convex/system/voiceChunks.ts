import { saveMessage } from "@convex-dev/agent";
import { v } from "convex/values";
import { components, internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";
import { recordAnalyticsTurn } from "../lib/analyticsStore";
import { answerLanguageValidator } from "../lib/languageDetection";
import { findVoiceMerge, requireContactSession } from "../lib/voiceMergeStore";
import {
	VOICE_LOCK_KEY,
	voiceLockThreadId,
	voiceTranscriptEntryValidator,
} from "../lib/voiceTranscript";
import { emitMessageCreated } from "../lib/webhookEvents";
import {
	requirePendingMessageRequest,
	touchMessageRequest,
} from "./messageRequests";

const chunkResultValidator = v.union(
	v.object({
		status: v.literal("merged"),
		nextChunk: v.number(),
		mergedMessages: v.number(),
	}),
	v.object({ status: v.literal("stale") }),
	v.object({ status: v.literal("target_unavailable") }),
	v.object({ status: v.literal("transcript_changed") }),
);

const finishResultValidator = v.union(
	v.object({
		status: v.literal("merged"),
		conversationId: v.id("conversations"),
		threadId: v.string(),
		mergedMessages: v.number(),
	}),
	v.object({ status: v.literal("stale") }),
	v.object({ status: v.literal("incomplete") }),
	v.object({ status: v.literal("target_unavailable") }),
);

export const mergeChunk = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
		chunkIndex: v.number(),
		chunkHash: v.string(),
		claimToken: v.string(),
		language: answerLanguageValidator,
		entries: v.array(voiceTranscriptEntryValidator),
	},
	returns: chunkResultValidator,
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const threadId = voiceLockThreadId(args.contactSessionId, args.callId);
		const lock = await requirePendingMessageRequest(
			ctx,
			threadId,
			VOICE_LOCK_KEY,
			args.claimToken,
		);
		if (!lock) return { status: "stale" as const };

		const merge = await findVoiceMerge(ctx, args.contactSessionId, args.callId);
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket ||
			merge.conversationId !== args.conversationId
		) {
			return { status: "target_unavailable" as const };
		}
		if (merge.claimToken !== args.claimToken) {
			return { status: "stale" as const };
		}
		if (merge.status === "merged" || merge.nextChunk !== args.chunkIndex) {
			return { status: "stale" as const };
		}
		if (merge.chunkHashes[args.chunkIndex] !== args.chunkHash) {
			return { status: "transcript_changed" as const };
		}

		const conversation = await ctx.db.get(args.conversationId);
		if (
			!conversation ||
			conversation.contactSessionId !== session._id ||
			conversation.organizationId !== session.organizationId
		) {
			return { status: "target_unavailable" as const };
		}
		if (conversation.status === "resolved") {
			return { status: "target_unavailable" as const };
		}

		let lastSaved: {
			text: string;
			role: "user";
			at: number;
		} | null = null;
		let saved = 0;

		for (const item of args.entries) {
			if (item.role !== "user") continue;
			const { message, messageId } = await saveMessage(ctx, components.agent, {
				threadId: conversation.threadId,
				message: { role: "user", content: item.text },
				metadata: {
					provider: "vapi",
					providerMetadata: {
						askly: {
							source: "voice",
							verified: false,
							callId: args.callId,
							chunkIndex: args.chunkIndex,
							language: args.language,
						},
					},
				},
			});
			saved += 1;
			lastSaved = {
				text: item.text,
				role: "user",
				at: message._creationTime,
			};
			if (item.startTurn) {
				try {
					await recordAnalyticsTurn(ctx, {
						organizationId: conversation.organizationId,
						prompt: item.text,
						answered: false,
						documents: [],
						at: message._creationTime,
					});
				} catch (error) {
					console.error("Failed to record voice analytics", error);
				}
			}
			await emitMessageCreated(ctx, {
				organizationId: conversation.organizationId,
				conversationId: conversation._id,
				threadId: conversation.threadId,
				role: "user",
				text: item.text,
				at: message._creationTime,
				messageId,
			});
		}

		const now = Date.now();
		await ctx.db.patch(merge._id, {
			nextChunk: args.chunkIndex + 1,
			mergedMessages: merge.mergedMessages + saved,
			heartbeatAt: now,
			updatedAt: now,
		});
		await touchMessageRequest(ctx, lock._id, now);

		if (lastSaved) {
			await ctx.runMutation(internal.system.conversations.updateLastMessage, {
				conversationId: conversation._id,
				...lastSaved,
			});
		}

		return {
			status: "merged" as const,
			nextChunk: args.chunkIndex + 1,
			mergedMessages: merge.mergedMessages + saved,
		};
	},
});

export const finishMerge = internalMutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
		claimToken: v.string(),
	},
	returns: finishResultValidator,
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const threadId = voiceLockThreadId(args.contactSessionId, args.callId);
		const lock = await requirePendingMessageRequest(
			ctx,
			threadId,
			VOICE_LOCK_KEY,
			args.claimToken,
		);
		if (!lock) return { status: "stale" as const };

		const merge = await findVoiceMerge(ctx, args.contactSessionId, args.callId);
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket
		) {
			return { status: "target_unavailable" as const };
		}
		if (merge.claimToken !== args.claimToken) {
			return { status: "stale" as const };
		}
		if (merge.status === "merged") {
			await ctx.db.delete(lock._id);
			return {
				status: "merged" as const,
				conversationId: merge.conversationId,
				threadId: merge.threadId,
				mergedMessages: merge.mergedMessages,
			};
		}
		if (merge.nextChunk < merge.chunkCount) {
			return { status: "incomplete" as const };
		}

		const conversation = await ctx.db.get(merge.conversationId);
		if (
			!conversation ||
			conversation.contactSessionId !== session._id ||
			conversation.organizationId !== session.organizationId ||
			conversation.status === "resolved"
		) {
			return { status: "target_unavailable" as const };
		}

		const now = Date.now();
		await ctx.db.patch(merge._id, {
			status: "merged",
			heartbeatAt: now,
			updatedAt: now,
		});
		await ctx.db.delete(lock._id);

		if (conversation.status === "escalated") {
			await ctx.runMutation(internal.system.handoffPackets.generate, {
				threadId: conversation.threadId,
			});
		}

		return {
			status: "merged" as const,
			conversationId: merge.conversationId,
			threadId: merge.threadId,
			mergedMessages: merge.mergedMessages,
		};
	},
});
