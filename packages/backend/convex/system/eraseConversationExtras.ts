import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { supportAgent } from "./ai/agents/supportAgent";

const HANDOFF_ERASE_BATCH = 16;

export const eraseConversationHandoffPackets = async (
	ctx: MutationCtx,
	conversationId: Doc<"conversations">["_id"],
	threadId: string,
): Promise<number> => {
	let erased = 0;
	const byConversation = await ctx.db
		.query("handoffPackets")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", conversationId),
		)
		.take(HANDOFF_ERASE_BATCH);
	for (const packet of byConversation) {
		await ctx.db.delete(packet._id);
		erased += 1;
	}
	const byThread = await ctx.db
		.query("handoffPackets")
		.withIndex("by_thread_id", (q) => q.eq("threadId", threadId))
		.take(HANDOFF_ERASE_BATCH);
	for (const packet of byThread) {
		if (packet.conversationId === conversationId) continue;
		await ctx.db.delete(packet._id);
		erased += 1;
	}
	return erased;
};

export const eraseConversationExtras = async (
	ctx: MutationCtx,
	conversation: Doc<"conversations">,
): Promise<number> => {
	const handoffs = await eraseConversationHandoffPackets(
		ctx,
		conversation._id,
		conversation.threadId,
	);
	await supportAgent.deleteThreadAsync(ctx, {
		threadId: conversation.threadId,
	});
	return handoffs;
};
