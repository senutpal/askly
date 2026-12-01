import type { DatabaseReader, MutationCtx } from "../_generated/server";
import { recordAnalyticsStatusChange } from "./analyticsStore";
import { uniqueDoc } from "./uniqueDoc";

const statuses = ["unresolved", "escalated", "resolved"] as const;

export type ConversationStatus = (typeof statuses)[number];

export type ConversationCounts = Record<ConversationStatus, number>;

const COUNT_PAGE_SIZE = 512;

export const emptyConversationCounts = (): ConversationCounts => ({
	unresolved: 0,
	escalated: 0,
	resolved: 0,
});

export const countConversations = async (
	db: DatabaseReader,
	organizationId: string,
): Promise<ConversationCounts> => {
	const counts = emptyConversationCounts();
	let cursor: string | null = null;

	do {
		const page = await db
			.query("conversations")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", organizationId),
			)
			.paginate({ cursor, numItems: COUNT_PAGE_SIZE });

		for (const conversation of page.page) {
			counts[conversation.status] += 1;
		}
		cursor = page.isDone ? null : page.continueCursor;
	} while (cursor);

	return counts;
};

export const upsertConversationStats = async (
	ctx: MutationCtx,
	organizationId: string,
	counts: ConversationCounts,
) => {
	const fields = { ...counts, updatedAt: Date.now() };
	const existing = await uniqueDoc(
		ctx.db
			.query("conversationStats")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", organizationId),
			),
	);

	if (existing) {
		await ctx.db.patch(existing._id, fields);
		return;
	}

	await ctx.db.insert("conversationStats", { organizationId, ...fields });
};

export const adjustConversationStats = async (
	ctx: MutationCtx,
	args: {
		organizationId: string;
		from?: ConversationStatus;
		to?: ConversationStatus;
	},
) => {
	if (args.from === args.to) return;

	const at = Date.now();
	await recordAnalyticsStatusChange(ctx, {
		organizationId: args.organizationId,
		from: args.from,
		to: args.to,
		at,
	});

	const stats = await uniqueDoc(
		ctx.db
			.query("conversationStats")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			),
	);

	if (!stats) {
		const counts = await countConversations(ctx.db, args.organizationId);
		await upsertConversationStats(ctx, args.organizationId, counts);
		return;
	}

	const changes: Partial<Record<ConversationStatus, number>> = {};
	if (args.from) {
		changes[args.from] = Math.max(0, stats[args.from] - 1);
	}
	if (args.to) {
		changes[args.to] = stats[args.to] + 1;
	}

	await ctx.db.patch(stats._id, {
		...changes,
		updatedAt: Date.now(),
	});
};
