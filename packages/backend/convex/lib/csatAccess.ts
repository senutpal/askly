import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { ErrorCodes } from "./errors";

export const requireCsatSessionConversation = async (
	ctx: QueryCtx | MutationCtx,
	args: {
		contactSessionId: Id<"contactSessions">;
		conversationId: Id<"conversations">;
	},
) => {
	const session = await ctx.db.get(args.contactSessionId);
	if (!session || session.expiresAt < Date.now()) {
		throw new ConvexError({
			code: ErrorCodes.UNAUTHORIZED,
			message: "Invalid Session",
		});
	}

	const conversation = await ctx.db.get(args.conversationId);
	if (!conversation || conversation.contactSessionId !== session._id) {
		throw new ConvexError({
			code: ErrorCodes.FORBIDDEN,
			message: "Conversation does not belong to this session",
		});
	}
	if (conversation.organizationId !== session.organizationId) {
		throw new ConvexError({
			code: ErrorCodes.FORBIDDEN,
			message: "Conversation organization does not match this session",
		});
	}

	return { session, conversation };
};
