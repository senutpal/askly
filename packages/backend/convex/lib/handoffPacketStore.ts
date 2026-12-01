import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { uniqueDoc } from "./uniqueDoc";

export const findHandoffPacket = async (
	ctx: QueryCtx | MutationCtx,
	conversationId: Id<"conversations">,
) =>
	await uniqueDoc(
		ctx.db
			.query("handoffPackets")
			.withIndex("by_conversation_id", (q) =>
				q.eq("conversationId", conversationId),
			),
	);

export const upsertHandoffPacket = async (
	ctx: MutationCtx,
	args: {
		organizationId: string;
		conversationId: Id<"conversations">;
		threadId: string;
		transcript: string;
		intentKey: string;
		intentLabel: string;
		citations: {
			id: string;
			title: string;
			snippet: string;
			page?: string;
			url?: string;
		}[];
		draftReply: string;
	},
) => {
	const existing = await findHandoffPacket(ctx, args.conversationId);
	const now = Date.now();
	if (existing) {
		await ctx.db.patch(existing._id, {
			transcript: args.transcript,
			intentKey: args.intentKey,
			intentLabel: args.intentLabel,
			citations: args.citations,
			draftReply: args.draftReply,
			updatedAt: now,
		});
		return existing._id;
	}
	return await ctx.db.insert("handoffPackets", {
		organizationId: args.organizationId,
		conversationId: args.conversationId,
		threadId: args.threadId,
		transcript: args.transcript,
		intentKey: args.intentKey,
		intentLabel: args.intentLabel,
		citations: args.citations,
		draftReply: args.draftReply,
		createdAt: now,
		updatedAt: now,
	});
};
