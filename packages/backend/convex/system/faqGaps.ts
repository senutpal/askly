import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalMutation } from "../_generated/server";
import {
	FAQ_DIGEST_SCRUB_BATCH,
	FAQ_GAP_QUESTION_MAX_LENGTH,
	FAQ_GAP_SCAN_LIMIT,
	FAQ_GAP_TOP_ITEMS,
	isSupportQuestion,
	normalizeQuestion,
	previousWeekRange,
	startOfWeek,
} from "../lib/faqGaps";
import { applyContribution } from "../lib/unansweredContributors";
import { isErasedContributor } from "../lib/unansweredContributorTombs";
import { contributorKeyOf } from "../lib/unansweredContributorTypes";
import { uniqueDoc } from "../lib/uniqueDoc";

const unchangedItems = (
	before: readonly {
		question: string;
		count: number;
		lastSeenAt: number;
	}[],
	after: readonly {
		question: string;
		count: number;
		lastSeenAt: number;
	}[],
) =>
	before.length === after.length &&
	before.every(
		(item, index) =>
			item.question === after[index]?.question &&
			item.count === after[index]?.count &&
			item.lastSeenAt === after[index]?.lastSeenAt,
	);

export const recordUnansweredQuestion = internalMutation({
	args: {
		organizationId: v.string(),
		question: v.string(),
		threadId: v.optional(v.string()),
		conversationId: v.optional(v.id("conversations")),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const question = args.question.trim().slice(0, FAQ_GAP_QUESTION_MAX_LENGTH);
		if (!isSupportQuestion(question)) return null;

		const conversationId = args.conversationId;
		let conversation: Doc<"conversations"> | null = null;
		if (conversationId) {
			conversation = await ctx.db.get(conversationId);
			if (
				!conversation ||
				conversation.organizationId !== args.organizationId ||
				(args.threadId !== undefined && conversation.threadId !== args.threadId)
			) {
				return null;
			}
		} else if (args.threadId) {
			const threadId = args.threadId;
			conversation = await ctx.db
				.query("conversations")
				.withIndex("by_thread_id", (q) => q.eq("threadId", threadId))
				.first();
			if (
				!conversation ||
				conversation.organizationId !== args.organizationId
			) {
				return null;
			}
		}

		const effectiveConversationId = conversation?._id ?? conversationId;
		const effectiveThreadId = args.threadId ?? conversation?.threadId;
		const contributorKey = contributorKeyOf(
			effectiveConversationId,
			effectiveThreadId,
		);
		if (!contributorKey) return null;
		if (
			await isErasedContributor(
				ctx,
				args.organizationId,
				effectiveConversationId,
				effectiveThreadId,
			)
		) {
			return null;
		}

		await applyContribution(ctx, {
			organizationId: args.organizationId,
			question,
			normalizedQuestion: normalizeQuestion(question),
			weekStart: startOfWeek(Date.now()),
			seenAt: Date.now(),
			...(effectiveConversationId !== undefined
				? { conversationId: effectiveConversationId }
				: {}),
			...(effectiveThreadId !== undefined
				? { threadId: effectiveThreadId }
				: {}),
			contributorKey,
		});

		return null;
	},
});

export const generateWeeklyDigests = internalMutation({
	args: {
		afterOrganizationId: v.optional(v.string()),
		periodStart: v.optional(v.number()),
		periodEnd: v.optional(v.number()),
	},
	returns: v.object({ started: v.boolean() }),
	handler: async (ctx, args) => {
		const range = previousWeekRange(Date.now());
		const periodStart = args.periodStart ?? range.periodStart;
		const periodEnd = args.periodEnd ?? range.periodEnd;
		const after = args.afterOrganizationId;

		const next = after
			? await ctx.db
					.query("unansweredQuestions")
					.withIndex("by_organization_id_and_week_start", (q) =>
						q.gt("organizationId", after),
					)
					.first()
			: await ctx.db
					.query("unansweredQuestions")
					.withIndex("by_organization_id_and_week_start")
					.first();

		if (!next) return { started: false };

		await ctx.scheduler.runAfter(
			0,
			internal.system.faqGaps.generateOrganizationDigest,
			{ organizationId: next.organizationId, periodStart, periodEnd },
		);

		return { started: true };
	},
});

export const generateOrganizationDigest = internalMutation({
	args: {
		organizationId: v.string(),
		periodStart: v.number(),
		periodEnd: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const rows = await ctx.db
			.query("unansweredQuestions")
			.withIndex("by_organization_id_and_week_start", (q) =>
				q
					.eq("organizationId", args.organizationId)
					.eq("weekStart", args.periodStart),
			)
			.take(FAQ_GAP_SCAN_LIMIT);

		const existing = await uniqueDoc(
			ctx.db
				.query("faqGapDigests")
				.withIndex("by_organization_id_and_period_start", (q) =>
					q
						.eq("organizationId", args.organizationId)
						.eq("periodStart", args.periodStart),
				),
		);

		if (rows.length === 0) {
			if (existing) await ctx.db.delete(existing._id);
		} else {
			const items = rows
				.sort(
					(a, b) =>
						b.count - a.count ||
						b.lastSeenAt - a.lastSeenAt ||
						a.question.localeCompare(b.question),
				)
				.slice(0, FAQ_GAP_TOP_ITEMS)
				.map((row) => ({
					question: row.question,
					count: row.count,
					lastSeenAt: row.lastSeenAt,
				}));

			const fields = {
				periodEnd: args.periodEnd,
				generatedAt: Date.now(),
				items,
			};
			if (existing) {
				await ctx.db.patch(existing._id, fields);
			} else {
				await ctx.db.insert("faqGapDigests", {
					organizationId: args.organizationId,
					periodStart: args.periodStart,
					...fields,
				});
			}
		}

		await ctx.scheduler.runAfter(
			0,
			internal.system.faqGaps.generateWeeklyDigests,
			{
				afterOrganizationId: args.organizationId,
				periodStart: args.periodStart,
				periodEnd: args.periodEnd,
			},
		);

		return null;
	},
});

export const scrubOrganizationDigests = internalMutation({
	args: {
		organizationId: v.string(),
		cursor: v.optional(v.number()),
	},
	returns: v.object({
		scanned: v.number(),
		removed: v.number(),
		nextCursor: v.union(v.number(), v.null()),
		more: v.boolean(),
	}),
	handler: async (ctx, args) => {
		const beforePeriodStart = args.cursor;
		const digests = await ctx.db
			.query("faqGapDigests")
			.withIndex("by_organization_id_and_period_start", (q) => {
				const scoped = q.eq("organizationId", args.organizationId);
				return beforePeriodStart === undefined
					? scoped
					: scoped.lt("periodStart", beforePeriodStart);
			})
			.order("desc")
			.take(FAQ_DIGEST_SCRUB_BATCH + 1);
		const page = digests.slice(0, FAQ_DIGEST_SCRUB_BATCH);
		let removed = 0;

		for (const digest of page) {
			const kept: typeof digest.items = [];
			for (const item of digest.items) {
				const source = await ctx.db
					.query("unansweredQuestions")
					.withIndex(
						"by_organization_id_and_normalized_question_and_week_start",
						(q) =>
							q
								.eq("organizationId", args.organizationId)
								.eq("normalizedQuestion", normalizeQuestion(item.question))
								.eq("weekStart", digest.periodStart),
					)
					.first();
				if (!source) continue;
				kept.push({
					question: source.question,
					count: source.count,
					lastSeenAt: source.lastSeenAt,
				});
			}
			if (unchangedItems(digest.items, kept)) continue;
			removed += digest.items.length - kept.length;
			if (kept.length === 0) {
				await ctx.db.delete(digest._id);
			} else {
				await ctx.db.patch(digest._id, { items: kept });
			}
		}

		const more = digests.length > FAQ_DIGEST_SCRUB_BATCH;
		const last = page[page.length - 1];
		return {
			scanned: page.length,
			removed,
			nextCursor: more && last ? last.periodStart : null,
			more,
		};
	},
});
