import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { UNANSWERED_CONTRIBUTOR_LIMIT } from "../lib/faqGaps";
import { recomputeUnansweredAggregate } from "../lib/unansweredContributors";

const BACKFILL_BATCH = 100;
const DEDUPE_BATCH = 100;

const cursorArg = v.optional(v.string());

const nonEmptyCursor = (cursor: string | undefined) =>
	cursor && cursor.length > 0 ? cursor : null;

const duplicateDocs = <T>(docs: T[], keyOf: (doc: T) => string) => {
	const seen = new Set<string>();
	const duplicates: T[] = [];

	for (const doc of docs) {
		const key = keyOf(doc);
		if (seen.has(key)) duplicates.push(doc);
		else seen.add(key);
	}

	return duplicates;
};

export const backfillUpdatedAt = internalMutation({
	args: {
		table: v.union(v.literal("widgetSettings"), v.literal("plugins")),
		cursor: cursorArg,
	},
	returns: v.object({
		patched: v.number(),
		done: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, args) => {
		const page = await ctx.db.query(args.table).paginate({
			cursor: nonEmptyCursor(args.cursor),
			numItems: BACKFILL_BATCH,
		});

		let patched = 0;
		for (const doc of page.page) {
			if (doc.updatedAt !== undefined) continue;
			await ctx.db.patch(doc._id, { updatedAt: doc._creationTime });
			patched += 1;
		}

		return {
			patched,
			done: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

export const dedupeWidgetSettings = internalMutation({
	args: { cursor: cursorArg },
	returns: v.object({
		deleted: v.number(),
		done: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, args) => {
		const page = await ctx.db
			.query("widgetSettings")
			.withIndex("by_organization_id")
			.paginate({
				cursor: nonEmptyCursor(args.cursor),
				numItems: DEDUPE_BATCH,
			});

		let deleted = 0;
		for (const doc of duplicateDocs(page.page, (doc) => doc.organizationId)) {
			await ctx.db.delete(doc._id);
			deleted += 1;
		}

		return {
			deleted,
			done: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

export const dedupePlugins = internalMutation({
	args: { cursor: cursorArg },
	returns: v.object({
		deleted: v.number(),
		done: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, args) => {
		const page = await ctx.db
			.query("plugins")
			.withIndex("by_organization_id_and_service")
			.paginate({
				cursor: nonEmptyCursor(args.cursor),
				numItems: DEDUPE_BATCH,
			});

		let deleted = 0;
		for (const doc of duplicateDocs(
			page.page,
			(doc) => `${doc.organizationId}:${doc.service}`,
		)) {
			await ctx.db.delete(doc._id);
			deleted += 1;
		}

		return {
			deleted,
			done: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

export const dedupeAiSettings = internalMutation({
	args: { cursor: cursorArg },
	returns: v.object({
		deleted: v.number(),
		done: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, args) => {
		const page = await ctx.db
			.query("aiSettings")
			.withIndex("by_organization_id")
			.paginate({
				cursor: nonEmptyCursor(args.cursor),
				numItems: DEDUPE_BATCH,
			});

		let deleted = 0;
		for (const doc of duplicateDocs(page.page, (doc) => doc.organizationId)) {
			await ctx.db.delete(doc._id);
			deleted += 1;
		}

		return {
			deleted,
			done: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

export const dedupeConversationStats = internalMutation({
	args: { cursor: cursorArg },
	returns: v.object({
		deleted: v.number(),
		done: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, args) => {
		const page = await ctx.db
			.query("conversationStats")
			.withIndex("by_organization_id")
			.paginate({
				cursor: nonEmptyCursor(args.cursor),
				numItems: DEDUPE_BATCH,
			});

		let deleted = 0;
		for (const doc of duplicateDocs(page.page, (doc) => doc.organizationId)) {
			await ctx.db.delete(doc._id);
			deleted += 1;
		}

		return {
			deleted,
			done: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

export const dedupeRateLimits = internalMutation({
	args: { cursor: cursorArg },
	returns: v.object({
		deleted: v.number(),
		done: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, args) => {
		const page = await ctx.db
			.query("rateLimits")
			.withIndex("by_key")
			.paginate({
				cursor: nonEmptyCursor(args.cursor),
				numItems: DEDUPE_BATCH,
			});

		let deleted = 0;
		for (const doc of duplicateDocs(page.page, (doc) => doc.key)) {
			await ctx.db.delete(doc._id);
			deleted += 1;
		}

		return {
			deleted,
			done: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

export const backfillUnansweredContributors = internalMutation({
	args: { cursor: cursorArg },
	returns: v.object({
		patched: v.number(),
		skipped: v.number(),
		done: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, args) => {
		const page = await ctx.db.query("unansweredQuestions").paginate({
			cursor: nonEmptyCursor(args.cursor),
			numItems: BACKFILL_BATCH,
		});

		let patched = 0;
		let skipped = 0;
		for (const doc of page.page) {
			const contributors = await ctx.db
				.query("unansweredQuestionContributors")
				.withIndex("by_question", (q) => q.eq("unansweredQuestionId", doc._id))
				.take(UNANSWERED_CONTRIBUTOR_LIMIT + 1);

			let trackedSum = 0;
			for (const contributor of contributors) trackedSum += contributor.count;

			if (
				doc.untrackedCount !== undefined &&
				doc.count === trackedSum + doc.untrackedCount
			) {
				skipped += 1;
				continue;
			}

			const untracked = Math.max(doc.count - trackedSum, 0);
			await ctx.db.patch(doc._id, {
				untrackedCount: untracked,
				count: trackedSum + untracked,
				...(untracked > 0 ? { legacyAttribution: true } : {}),
			});
			await recomputeUnansweredAggregate(ctx, doc._id);
			patched += 1;
		}

		return {
			patched,
			skipped,
			done: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});
