import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { uniqueDoc } from "./uniqueDoc";
import { requireContactSession } from "./voiceMergeStore";

export const MAX_CALL_TICKET_CHARS = 120;
export const VOICE_CALL_TICKET_TTL_MS = 24 * 60 * 60_000;

export const findVoiceCallTicket = (
	ctx: MutationCtx | QueryCtx,
	ticket: string,
): Promise<Doc<"voiceCallTickets"> | null> =>
	uniqueDoc(
		ctx.db
			.query("voiceCallTickets")
			.withIndex("by_ticket", (q) => q.eq("ticket", ticket)),
	);

export const resolveVoiceCallTicket = async (
	ctx: MutationCtx | QueryCtx,
	args: {
		ticket: string;
		contactSessionId: Id<"contactSessions">;
	},
	opts?: { allowExpired?: boolean },
): Promise<Doc<"voiceCallTickets"> | null> => {
	const session = await requireContactSession(ctx, args.contactSessionId);
	const ticket = await findVoiceCallTicket(ctx, args.ticket);
	if (
		!ticket ||
		ticket.contactSessionId !== session._id ||
		ticket.organizationId !== session.organizationId
	) {
		return null;
	}
	if (!opts?.allowExpired && ticket.expiresAt <= Date.now()) return null;
	return ticket;
};
