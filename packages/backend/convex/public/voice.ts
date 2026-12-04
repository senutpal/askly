import { type Infer, v } from "convex/values";
import { action } from "../_generated/server";
import { appError, ErrorCodes } from "../lib/errors";
import { MAX_CALL_TICKET_CHARS } from "../lib/voiceCallTicket";
import { mergeResultValidator } from "../lib/voiceMergeResult";
import { runVoiceMerge } from "../lib/voiceMergeRunner";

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
		const callId = args.callId.trim();
		if (callId.length === 0 || callId.length > MAX_CALL_ID_CHARS) {
			throw appError(ErrorCodes.BAD_REQUEST, "Invalid call id");
		}
		const callTicket = args.callTicket.trim();
		if (callTicket.length === 0 || callTicket.length > MAX_CALL_TICKET_CHARS) {
			throw appError(ErrorCodes.BAD_REQUEST, "Invalid call ticket");
		}
		return await runVoiceMerge(ctx, {
			contactSessionId: args.contactSessionId,
			callId,
			callTicket,
			...(args.conversationId ? { conversationId: args.conversationId } : {}),
		});
	},
});
