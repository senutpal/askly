import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery } from "../_generated/server";
import { requireContactSession } from "../lib/voiceMergeStore";
import { VOICE_LOCK_KEY, voiceLockThreadId } from "../lib/voiceTranscript";

const recoveryValidator = v.object({
	conversationId: v.id("conversations"),
	threadId: v.string(),
	status: v.union(
		v.literal("merging"),
		v.literal("merged"),
		v.literal("target_unavailable"),
	),
	nextChunk: v.number(),
	chunkCount: v.number(),
	mergedMessages: v.number(),
	failureReason: v.optional(v.string()),
	partialInConversation: v.boolean(),
});

export const inspectVoiceMerge = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(recoveryValidator, v.null()),
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const merge = await ctx.db
			.query("voiceMerges")
			.withIndex("by_contact_session_id_and_call_id", (q) =>
				q.eq("contactSessionId", session._id).eq("callId", args.callId),
			)
			.unique();
		if (
			!merge ||
			merge.organizationId !== session.organizationId ||
			merge.callTicket !== args.callTicket
		) {
			return null;
		}
		return {
			conversationId: merge.conversationId,
			threadId: merge.threadId,
			status: merge.status,
			nextChunk: merge.nextChunk,
			chunkCount: merge.chunkCount,
			mergedMessages: merge.mergedMessages,
			...(merge.failureReason ? { failureReason: merge.failureReason } : {}),
			partialInConversation: merge.status === "merged",
		};
	},
});

export const retryVoiceMergeFinish = internalMutation({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.union(
		v.object({ status: v.literal("merged"), mergedMessages: v.number() }),
		v.object({ status: v.literal("in_progress") }),
		v.object({ status: v.literal("stale") }),
		v.object({ status: v.literal("incomplete") }),
		v.object({ status: v.literal("target_unavailable") }),
	),
	handler: async (ctx, args) => {
		const session = await requireContactSession(ctx, args.contactSessionId);
		const threadId = voiceLockThreadId(session._id, args.callId);
		const lock = await ctx.runMutation(
			internal.system.messageRequests.claimMessageRequest,
			{ threadId, key: VOICE_LOCK_KEY, contactSessionId: session._id },
		);
		if (lock.status === "duplicate") return { status: "in_progress" as const };
		const claimToken = lock.claimToken;
		const result = await ctx.runMutation(
			internal.system.voiceChunks.finishMerge,
			{
				contactSessionId: session._id,
				callId: args.callId,
				callTicket: args.callTicket,
				claimToken,
			},
		);
		if (result.status !== "merged") {
			await ctx.runMutation(
				internal.system.messageRequests.releaseMessageRequest,
				{
					threadId,
					key: VOICE_LOCK_KEY,
					claimToken,
				},
			);
		}
		if (result.status === "merged") {
			return {
				status: "merged" as const,
				mergedMessages: result.mergedMessages,
			};
		}
		return { status: result.status };
	},
});
