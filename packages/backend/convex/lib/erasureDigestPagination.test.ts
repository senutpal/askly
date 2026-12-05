import { convexTest } from "convex-test";
import { afterEach, expect, it, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { supportAgent } from "../system/ai/agents/supportAgent";
import { eraseUnansweredPage } from "../system/eraseConversationExtras";
import { startOfWeek } from "./faqGaps";

const modules = import.meta.glob(["../**/*.ts", "!../**/*.test.ts"]);

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

it("finishes extras erasure after digest pages continue", async () => {
	vi.useFakeTimers();
	const t = convexTest(schema, modules);
	const deleteThread = vi
		.spyOn(supportAgent, "deleteThreadAsync")
		.mockResolvedValue(undefined);
	const ids = await t.run(async (ctx) => {
		const contactSessionId = await ctx.db.insert("contactSessions", {
			name: "Ada Lovelace",
			email: "ada@example.com",
			organizationId: "org_a",
			expiresAt: Date.now() + 60_000,
		});
		const conversationId = await ctx.db.insert("conversations", {
			threadId: "thread_a",
			organizationId: "org_a",
			contactSessionId,
			status: "unresolved",
		});
		const jobId = await ctx.db.insert("erasureJobs", {
			scope: "conversation",
			organizationId: "org_a",
			conversationId,
			threadId: "thread_a",
			stages: ["extras"],
			createdAt: 1_000,
			updatedAt: 1_000,
		});
		for (let i = 0; i < 30; i += 1) {
			const weekStart = 1_000 + i * 1_000;
			await ctx.db.insert("faqGapDigests", {
				organizationId: "org_a",
				periodStart: weekStart,
				periodEnd: weekStart + 1_000,
				generatedAt: 3_000,
				items: [
					{
						question: "How do I reset my password?",
						count: 7,
						lastSeenAt: 2_000,
					},
				],
			});
		}
		return { conversationId, jobId };
	});

	await t.mutation(
		internal.system.eraseConversationExtras.eraseConversationExtras,
		{
			...ids,
			threadId: "thread_a",
			organizationId: "org_a",
			scrubDigests: true,
		},
	);
	await t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(0));
	await vi.runAllTimersAsync();

	const job = await t.run((ctx) => ctx.db.get(ids.jobId));
	expect(job).toBeNull();
	expect(deleteThread).toHaveBeenCalledOnce();
	const digests = await t.run((ctx) => ctx.db.query("faqGapDigests").collect());
	expect(digests).toHaveLength(0);
});

it("scrubs an older contributor's digest on an older page past the first batch", async () => {
	vi.useFakeTimers();
	const t = convexTest(schema, modules);
	vi.spyOn(supportAgent, "deleteThreadAsync").mockResolvedValue(undefined);
	const OLD_WEEK = 1_000;
	const Q = "How do I reset my password?";
	const NQ = "how do i reset my password";
	const ids = await t.run(async (ctx) => {
		const contactSessionId = await ctx.db.insert("contactSessions", {
			name: "Older Contributor",
			email: "old@example.com",
			organizationId: "org_a",
			expiresAt: Date.now() + 60_000,
		});
		const conversationId = await ctx.db.insert("conversations", {
			threadId: "thread_old",
			organizationId: "org_a",
			contactSessionId,
			status: "unresolved",
		});
		await ctx.db.insert("faqGapDigests", {
			organizationId: "org_a",
			periodStart: OLD_WEEK,
			periodEnd: OLD_WEEK + 1_000,
			generatedAt: 3_000,
			items: [{ question: Q, count: 1, lastSeenAt: 2_000 }],
		});
		await ctx.db.insert("unansweredQuestions", {
			organizationId: "org_a",
			question: Q,
			normalizedQuestion: NQ,
			weekStart: OLD_WEEK,
			count: 1,
			firstSeenAt: 1_000,
			lastSeenAt: 2_000,
			threadId: "thread_old",
			conversationId,
		});
		for (let i = 1; i <= 30; i += 1) {
			const weekStart = OLD_WEEK + i * 1_000;
			await ctx.db.insert("faqGapDigests", {
				organizationId: "org_a",
				periodStart: weekStart,
				periodEnd: weekStart + 1_000,
				generatedAt: 3_000,
				items: [{ question: "Unrelated?", count: 1, lastSeenAt: 2_000 }],
			});
		}
		return { conversationId };
	});

	await t.mutation(
		internal.system.eraseConversationExtras.eraseConversationExtras,
		{
			conversationId: ids.conversationId,
			threadId: "thread_old",
			organizationId: "org_a",
		},
	);
	await t.finishAllScheduledFunctions(() => vi.advanceTimersByTime(0));
	await vi.runAllTimersAsync();

	const olderDigest = await t.run((ctx) =>
		ctx.db
			.query("faqGapDigests")
			.withIndex("by_organization_id_and_period_start", (q) =>
				q.eq("organizationId", "org_a").eq("periodStart", OLD_WEEK),
			)
			.first(),
	);
	expect(olderDigest).toBeNull();
});

it("removes an earlier contributor from a shared aggregate and rebuilds digest counts", async () => {
	const t = convexTest(schema, modules);
	const Q = "How do I reset my password?";
	const week = startOfWeek(Date.now());
	const ids = await t.run(async (ctx) => {
		const mkConv = async (threadId: string) => {
			const contactSessionId = await ctx.db.insert("contactSessions", {
				name: threadId,
				email: `${threadId}@example.com`,
				organizationId: "org_a",
				expiresAt: Date.now() + 60_000,
			});
			return ctx.db.insert("conversations", {
				threadId,
				organizationId: "org_a",
				contactSessionId,
				status: "unresolved",
			});
		};
		const oldConv = await mkConv("thread_old");
		const newConv = await mkConv("thread_new");
		return { oldConv, newConv };
	});

	await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
		organizationId: "org_a",
		question: Q,
		threadId: "thread_old",
		conversationId: ids.oldConv,
	});
	await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
		organizationId: "org_a",
		question: Q,
		threadId: "thread_new",
		conversationId: ids.newConv,
	});
	await t.run(async (ctx) => {
		await ctx.db.insert("faqGapDigests", {
			organizationId: "org_a",
			periodStart: week,
			periodEnd: week + 604_800_000,
			generatedAt: Date.now(),
			items: [{ question: Q, count: 2, lastSeenAt: Date.now() }],
		});
	});

	const before = await t.run((ctx) =>
		ctx.db.query("unansweredQuestions").first(),
	);
	expect(before?.count).toBe(2);

	await t.run((ctx) =>
		eraseUnansweredPage(ctx, {
			conversationId: ids.oldConv,
			threadId: "thread_old",
			organizationId: "org_a",
		}),
	);
	await t.mutation(internal.system.faqGaps.scrubOrganizationDigests, {
		organizationId: "org_a",
	});

	const after = await t.run(async (ctx) => ({
		rows: await ctx.db.query("unansweredQuestions").collect(),
		digests: await ctx.db.query("faqGapDigests").collect(),
	}));
	expect(after.rows).toHaveLength(1);
	expect(after.rows[0].count).toBe(1);
	expect(after.digests[0]?.items[0]?.count).toBe(1);
});

it("keeps per-contributor identity when one visitor contributes twice", async () => {
	const t = convexTest(schema, modules);
	const Q = "How do I reset my password?";
	const week = startOfWeek(Date.now());
	const ids = await t.run(async (ctx) => {
		const mkConv = async (threadId: string) => {
			const contactSessionId = await ctx.db.insert("contactSessions", {
				name: threadId,
				email: `${threadId}@example.com`,
				organizationId: "org_a",
				expiresAt: Date.now() + 60_000,
			});
			return ctx.db.insert("conversations", {
				threadId,
				organizationId: "org_a",
				contactSessionId,
				status: "unresolved",
			});
		};
		const oldConv = await mkConv("thread_old");
		const newConv = await mkConv("thread_new");
		return { oldConv, newConv };
	});

	for (let i = 0; i < 2; i += 1) {
		await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
			organizationId: "org_a",
			question: Q,
			threadId: "thread_old",
			conversationId: ids.oldConv,
		});
	}
	await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
		organizationId: "org_a",
		question: Q,
		threadId: "thread_new",
		conversationId: ids.newConv,
	});

	const contributorsBefore = await t.run((ctx) =>
		ctx.db.query("unansweredQuestionContributors").collect(),
	);
	expect(contributorsBefore).toHaveLength(2);
	expect(
		contributorsBefore.find((c) => c.threadId === "thread_old")?.count,
	).toBe(2);

	await t.run((ctx) =>
		eraseUnansweredPage(ctx, {
			conversationId: ids.oldConv,
			threadId: "thread_old",
			organizationId: "org_a",
		}),
	);

	const after = await t.run(async (ctx) => ({
		rows: await ctx.db.query("unansweredQuestions").collect(),
		contributors: await ctx.db
			.query("unansweredQuestionContributors")
			.collect(),
	}));
	expect(after.rows).toHaveLength(1);
	expect(after.rows[0].count).toBe(1);
	expect(after.contributors).toHaveLength(1);
	expect(after.contributors[0].threadId).toBe("thread_new");
	expect(after.contributors[0].conversationId).toBe(ids.newConv);
	expect(week).toBe(after.rows[0].weekStart);
});
