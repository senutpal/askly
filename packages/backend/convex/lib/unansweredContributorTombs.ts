import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { ContributorTarget } from "./unansweredContributorTypes";

export const findTombstone = async (
	ctx: MutationCtx,
	organizationId: string,
	conversationId: Id<"conversations"> | undefined,
	threadId: string | undefined,
) => {
	if (conversationId !== undefined) {
		const byConversation = await ctx.db
			.query("erasedContributors")
			.withIndex("by_organization_and_conversation", (q) =>
				q
					.eq("organizationId", organizationId)
					.eq("conversationId", conversationId),
			)
			.first();
		if (byConversation) return byConversation;
	}
	if (threadId !== undefined) {
		const byThread = await ctx.db
			.query("erasedContributors")
			.withIndex("by_organization_and_thread", (q) =>
				q.eq("organizationId", organizationId).eq("threadId", threadId),
			)
			.first();
		if (byThread) return byThread;
	}
	return null;
};

export const isErasedContributor = async (
	ctx: MutationCtx,
	organizationId: string,
	conversationId: Id<"conversations"> | undefined,
	threadId: string | undefined,
): Promise<boolean> => {
	const tombstone = await findTombstone(
		ctx,
		organizationId,
		conversationId,
		threadId,
	);
	return tombstone !== null;
};

export const writeErasedContributorTombstone = async (
	ctx: MutationCtx,
	target: ContributorTarget,
): Promise<void> => {
	if (target.conversationId === undefined && target.threadId === undefined) {
		return;
	}
	const existing = await findTombstone(
		ctx,
		target.organizationId,
		target.conversationId,
		target.threadId,
	);
	if (existing) return;
	await ctx.db.insert("erasedContributors", {
		organizationId: target.organizationId,
		...(target.conversationId !== undefined
			? { conversationId: target.conversationId }
			: {}),
		...(target.threadId !== undefined ? { threadId: target.threadId } : {}),
		erasedAt: Date.now(),
	});
};
