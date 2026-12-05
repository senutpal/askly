import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { appError, ErrorCodes } from "./errors";
import { uniqueDoc } from "./uniqueDoc";

export const requireContactSession = async (
	ctx: MutationCtx | QueryCtx,
	contactSessionId: Id<"contactSessions">,
): Promise<Doc<"contactSessions">> => {
	const session = await ctx.db.get(contactSessionId);
	if (!session || session.expiresAt < Date.now()) {
		throw appError(ErrorCodes.UNAUTHORIZED, "Invalid Session");
	}
	return session;
};

export const findVoiceMerge = async (
	ctx: MutationCtx | QueryCtx,
	contactSessionId: Id<"contactSessions">,
	callId: string,
): Promise<Doc<"voiceMerges"> | null> =>
	await uniqueDoc(
		ctx.db
			.query("voiceMerges")
			.withIndex("by_contact_session_id_and_call_id", (q) =>
				q.eq("contactSessionId", contactSessionId).eq("callId", callId),
			),
	);

export const markVoiceMergeUnavailable = async (
	ctx: MutationCtx,
	mergeId: Id<"voiceMerges">,
	reason: string,
) => {
	await ctx.db.patch(mergeId, {
		status: "target_unavailable",
		failureReason: reason,
		updatedAt: Date.now(),
	});
};
