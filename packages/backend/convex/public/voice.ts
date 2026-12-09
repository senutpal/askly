import { type Infer, v } from "convex/values";
import { internal } from "../_generated/api";
import { action, query } from "../_generated/server";
import { RATE_LIMITS } from "../lib/rateLimit";
import { MAX_CALL_TICKET_CHARS } from "../lib/voiceCallTicket";
import {
	failedVoiceMerge,
	mergeResultValidator,
} from "../lib/voiceMergeResult";
import { runVoiceMerge } from "../lib/voiceMergeRunner";
import { retryResultValidator } from "../lib/voiceRecoveryValidators";

const MAX_CALL_ID_CHARS = 200;
type MergeResult = Infer<typeof mergeResultValidator>;

export const mergeTranscript = action({
	args: {
		contactSessionId: v.id("contactSessions"),
		conversationId: v.optional(v.id("conversations")),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: mergeResultValidator,
	handler: async (ctx, args): Promise<MergeResult> => {
		const session = await ctx.runQuery(internal.system.contactSessions.getOne, {
			contactSessionId: args.contactSessionId,
		});

		try {
			await ctx.runMutation(internal.system.rateLimit.consumeMany, {
				buckets: [
					{
						key: `voice:session:${args.contactSessionId}`,
						...RATE_LIMITS.voiceMergePerSession,
					},
					{
						key: `voice:org:${session?.organizationId ?? "unknown"}`,
						...RATE_LIMITS.voiceMergePerOrganization,
					},
				],
			});
		} catch {
			return failedVoiceMerge(
				"Too many voice merge attempts. Please try again later.",
			);
		}

		const callId = args.callId.trim();
		if (callId.length === 0 || callId.length > MAX_CALL_ID_CHARS) {
			return failedVoiceMerge("Invalid call id.");
		}
		const callTicket = args.callTicket.trim();
		if (callTicket.length === 0 || callTicket.length > MAX_CALL_TICKET_CHARS) {
			return failedVoiceMerge("Invalid call ticket.");
		}
		try {
			return await runVoiceMerge(ctx, {
				contactSessionId: args.contactSessionId,
				callId,
				callTicket,
				...(args.conversationId ? { conversationId: args.conversationId } : {}),
			});
		} catch {
			return failedVoiceMerge(
				"Voice transcript merge failed. Please try again.",
				true,
			);
		}
	},
});

export const getVoiceMergeRecovery = query({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: v.any(),
	handler: async (ctx, args): Promise<unknown> => {
		const callId = args.callId.trim();
		if (callId.length === 0 || callId.length > MAX_CALL_ID_CHARS) return null;
		const callTicket = args.callTicket.trim();
		if (callTicket.length === 0 || callTicket.length > MAX_CALL_TICKET_CHARS) {
			return null;
		}
		return await ctx.runQuery(
			internal.system.voiceRecoveryInspect.inspectVoiceMerge,
			{
				contactSessionId: args.contactSessionId,
				callId,
				callTicket,
			},
		);
	},
});

export const retryVoiceMergeFinish = action({
	args: {
		contactSessionId: v.id("contactSessions"),
		callId: v.string(),
		callTicket: v.string(),
	},
	returns: retryResultValidator,
	handler: async (ctx, args): Promise<Infer<typeof retryResultValidator>> => {
		const session = await ctx.runQuery(internal.system.contactSessions.getOne, {
			contactSessionId: args.contactSessionId,
		});
		if (!session) {
			return {
				status: "target_unavailable" as const,
				reason: "invalid_session",
			};
		}
		try {
			await ctx.runMutation(internal.system.rateLimit.consumeMany, {
				buckets: [
					{
						key: `voice:session:${args.contactSessionId}`,
						...RATE_LIMITS.voiceMergePerSession,
					},
					{
						key: `voice:org:${session.organizationId}`,
						...RATE_LIMITS.voiceMergePerOrganization,
					},
				],
			});
		} catch {
			return {
				status: "target_unavailable" as const,
				reason: "too_many_voice_merge_attempts",
			};
		}
		const callId = args.callId.trim();
		if (callId.length === 0 || callId.length > MAX_CALL_ID_CHARS) {
			return {
				status: "target_unavailable" as const,
				reason: "invalid_call_id",
			};
		}
		const callTicket = args.callTicket.trim();
		if (callTicket.length === 0 || callTicket.length > MAX_CALL_TICKET_CHARS) {
			return {
				status: "target_unavailable" as const,
				reason: "invalid_call_ticket",
			};
		}
		return await ctx.runAction(
			internal.system.voiceRecovery.retryVoiceMergeFinish,
			{
				contactSessionId: args.contactSessionId,
				callId,
				callTicket,
			},
		);
	},
});
