import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import schema from "../schema";
import { supportAgent } from "../system/ai/agents/supportAgent";
import { eraseUnansweredPage } from "../system/eraseConversationExtras";
import { UNANSWERED_CONTRIBUTOR_LIMIT } from "./faqGaps";

const modules = import.meta.glob(["../**/*.ts", "!../**/*.test.ts"]);
const setup = () => convexTest(schema, modules);

const period = { periodStart: 1_000, periodEnd: 2_000 };
const startOfWeekForTest = (ts: number) => {
	const d = new Date(ts);
	const daysSinceMonday = (d.getUTCDay() + 6) % 7;
	const startOfDay = Date.UTC(
		d.getUTCFullYear(),
		d.getUTCMonth(),
		d.getUTCDate(),
	);
	return startOfDay - daysSinceMonday * 86_400_000;
};

describe("erasure privacy", () => {
	it("deletes shared unanswered aggregates tied to the erased conversation", async () => {
		const t = setup();
		const conversationId = await t.run(async (ctx) => {
			const contactSessionId = await ctx.db.insert("contactSessions", {
				name: "Ada Lovelace",
				email: "ada@example.com",
				organizationId: "org_a",
				expiresAt: Date.now() + 60_000,
			});
			return await ctx.db.insert("conversations", {
				threadId: "thread_a",
				organizationId: "org_a",
				contactSessionId,
				status: "unresolved",
			});
		});

		const done = await t.run(async (ctx) => {
			await ctx.db.insert("unansweredQuestions", {
				organizationId: "org_a",
				question: "How do I reset my password?",
				normalizedQuestion: "how do i reset my password",
				weekStart: period.periodStart,
				count: 7,
				firstSeenAt: 1_000,
				lastSeenAt: 2_000,
				threadId: "thread_a",
				conversationId,
			});
			await ctx.db.insert("unansweredQuestions", {
				organizationId: "org_a",
				question: "How do I export data?",
				normalizedQuestion: "how do i export data",
				weekStart: period.periodStart,
				count: 2,
				firstSeenAt: 1_000,
				lastSeenAt: 2_000,
				threadId: "thread_b",
			});
			return await eraseUnansweredPage(ctx, {
				conversationId,
				threadId: "thread_a",
				organizationId: "org_a",
			});
		});

		expect(done).toEqual({ done: true, deleted: 1, changed: 0 });
		const rows = await t.run((ctx) =>
			ctx.db.query("unansweredQuestions").collect(),
		);
		expect(rows).toHaveLength(1);
		expect(rows[0].normalizedQuestion).toBe("how do i export data");
	});

	it("scrubs digest items that no longer have a live source aggregate", async () => {
		const t = setup();
		await t.run(async (ctx) => {
			await ctx.db.insert("faqGapDigests", {
				organizationId: "org_a",
				...period,
				generatedAt: 3_000,
				items: [
					{
						question: "How do I reset my password?",
						count: 7,
						lastSeenAt: 2_000,
					},
					{
						question: "How do I export data?",
						count: 2,
						lastSeenAt: 2_000,
					},
				],
			});
			await ctx.db.insert("unansweredQuestions", {
				organizationId: "org_a",
				question: "How do I export data?",
				normalizedQuestion: "how do i export data",
				weekStart: period.periodStart,
				count: 2,
				firstSeenAt: 1_000,
				lastSeenAt: 2_000,
			});
		});

		const result = await t.mutation(
			internal.system.faqGaps.scrubOrganizationDigests,
			{ organizationId: "org_a" },
		);
		expect(result).toEqual({
			scanned: 1,
			removed: 1,
			nextCursor: null,
			more: false,
		});

		const digest = await t.run((ctx) => ctx.db.query("faqGapDigests").first());
		expect(digest?.items).toEqual([
			{ question: "How do I export data?", count: 2, lastSeenAt: 2_000 },
		]);
	});

	it("scrubs digests and completes the extras erasure stage", async () => {
		const t = setup();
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
			await ctx.db.insert("unansweredQuestions", {
				organizationId: "org_a",
				question: "How do I reset my password?",
				normalizedQuestion: "how do i reset my password",
				weekStart: period.periodStart,
				count: 7,
				firstSeenAt: 1_000,
				lastSeenAt: 2_000,
				threadId: "thread_a",
				conversationId,
			});
			await ctx.db.insert("faqGapDigests", {
				organizationId: "org_a",
				...period,
				generatedAt: 3_000,
				items: [
					{
						question: "How do I reset my password?",
						count: 7,
						lastSeenAt: 2_000,
					},
					{
						question: "How do I export data?",
						count: 2,
						lastSeenAt: 2_000,
					},
				],
			});
			await ctx.db.insert("unansweredQuestions", {
				organizationId: "org_a",
				question: "How do I export data?",
				normalizedQuestion: "how do i export data",
				weekStart: period.periodStart,
				count: 2,
				firstSeenAt: 1_000,
				lastSeenAt: 2_000,
			});
			return { conversationId, jobId };
		});

		await t.mutation(
			internal.system.eraseConversationExtras.eraseConversationExtras,
			{
				...ids,
				threadId: "thread_a",
				organizationId: "org_a",
			},
		);

		const digest = await t.run((ctx) => ctx.db.query("faqGapDigests").first());
		expect(digest?.items).toEqual([
			{ question: "How do I export data?", count: 2, lastSeenAt: 2_000 },
		]);
		const job = await t.run((ctx) => ctx.db.get(ids.jobId));
		expect(job).toBeNull();
		expect(deleteThread).toHaveBeenCalledOnce();
		deleteThread.mockRestore();
	});

	it("deletes a digest when a late regeneration finds no live source rows", async () => {
		const t = setup();
		await t.run(async (ctx) => {
			await ctx.db.insert("faqGapDigests", {
				organizationId: "org_a",
				...period,
				generatedAt: 3_000,
				items: [
					{
						question: "How do I reset my password?",
						count: 7,
						lastSeenAt: 2_000,
					},
				],
			});
		});

		await t.mutation(internal.system.faqGaps.generateOrganizationDigest, {
			organizationId: "org_a",
			...period,
		});

		const digest = await t.run((ctx) => ctx.db.query("faqGapDigests").first());
		expect(digest).toBeNull();
		await new Promise((resolve) => setTimeout(resolve, 0));
		await t.finishInProgressScheduledFunctions();
	});

	it("scrubs every digest page with a durable cursor when items are kept", async () => {
		const t = setup();
		await t.run(async (ctx) => {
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
						{
							question: "How do I export data?",
							count: 2,
							lastSeenAt: 2_000,
						},
					],
				});
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: "How do I reset my password?",
					normalizedQuestion: "how do i reset my password",
					weekStart,
					count: 7,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
				});
			}
		});

		const first = await t.mutation(
			internal.system.faqGaps.scrubOrganizationDigests,
			{ organizationId: "org_a" },
		);
		expect(first.scanned).toBe(25);
		expect(first.removed).toBe(25);
		expect(first.more).toBe(true);
		expect(first.nextCursor).toBeTruthy();

		const second = await t.mutation(
			internal.system.faqGaps.scrubOrganizationDigests,
			{ organizationId: "org_a", cursor: first.nextCursor ?? undefined },
		);
		expect(second.scanned).toBe(5);
		expect(second.removed).toBe(5);
		expect(second.more).toBe(false);
		expect(second.nextCursor).toBeNull();

		const digests = await t.run((ctx) =>
			ctx.db.query("faqGapDigests").collect(),
		);
		expect(digests).toHaveLength(30);
		for (const digest of digests) {
			expect(digest.items).toEqual([
				{
					question: "How do I reset my password?",
					count: 7,
					lastSeenAt: 2_000,
				},
			]);
		}
	});

	it("scrubs digests written after the first cursor page", async () => {
		const t = setup();
		await t.run(async (ctx) => {
			for (let i = 0; i < 26; i += 1) {
				const periodStart = 2_000 + i * 1_000;
				await ctx.db.insert("faqGapDigests", {
					organizationId: "org_a",
					periodStart,
					periodEnd: periodStart + 1_000,
					generatedAt: 3_000,
					items: [{ question: "Late question?", count: 1, lastSeenAt: 2_000 }],
				});
			}
		});

		const first = await t.mutation(
			internal.system.faqGaps.scrubOrganizationDigests,
			{ organizationId: "org_a" },
		);
		expect(first.more).toBe(true);

		await t.run(async (ctx) => {
			await ctx.db.insert("faqGapDigests", {
				organizationId: "org_a",
				periodStart: 1_000,
				periodEnd: 2_000,
				generatedAt: 4_000,
				items: [{ question: "Late question?", count: 1, lastSeenAt: 2_000 }],
			});
		});

		const second = await t.mutation(
			internal.system.faqGaps.scrubOrganizationDigests,
			{ organizationId: "org_a", cursor: first.nextCursor ?? undefined },
		);
		expect(second.scanned).toBe(2);
		expect(second.removed).toBe(2);
		expect(second.more).toBe(false);

		const digests = await t.run((ctx) =>
			ctx.db.query("faqGapDigests").collect(),
		);
		expect(digests).toHaveLength(0);
	});

	const mkConv = async (
		ctx: MutationCtx,
		threadId: string,
		organizationId = "org_a",
	) => {
		const contactSessionId = await ctx.db.insert("contactSessions", {
			name: threadId,
			email: `${threadId}@example.com`,
			organizationId,
			expiresAt: Date.now() + 60_000,
		});
		return ctx.db.insert("conversations", {
			threadId,
			organizationId,
			contactSessionId,
			status: "unresolved",
		});
	};

	describe("per-contributor unanswered tracking", () => {
		it("keeps per-contributor counts across multiple visitors and erases only the erased one", async () => {
			const t = setup();
			const Q = "How do I reset my password?";
			const ids = await t.run(async (ctx) => {
				const a = await mkConv(ctx, "thread_a");
				const b = await mkConv(ctx, "thread_b");
				const c = await mkConv(ctx, "thread_c");
				return { a, b, c };
			});
			const record = (
				threadId: string,
				conversationId: Id<"conversations">,
				question = Q,
			) =>
				t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
					organizationId: "org_a",
					question,
					threadId,
					conversationId,
				});
			await record("thread_a", ids.a);
			await record("thread_a", ids.a);
			await record("thread_b", ids.b);
			await record("thread_c", ids.c);

			const before = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(before.rows).toHaveLength(1);
			expect(before.rows[0].count).toBe(4);
			expect(before.contributors).toHaveLength(3);
			expect(
				before.contributors.find((c) => c.threadId === "thread_a")?.count,
			).toBe(2);

			const done = await t.run((ctx) =>
				eraseUnansweredPage(ctx, {
					conversationId: ids.b,
					threadId: "thread_b",
					organizationId: "org_a",
				}),
			);
			expect(done.done).toBe(true);
			expect(done.changed).toBe(1);

			const after = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(after.rows[0].count).toBe(3);
			expect(after.contributors).toHaveLength(2);
			expect(after.contributors.some((c) => c.threadId === "thread_b")).toBe(
				false,
			);
		});

		it("removes the aggregate and scrubs the digest when the last contributor is erased", async () => {
			const t = setup();
			const deleteThread = vi
				.spyOn(supportAgent, "deleteThreadAsync")
				.mockResolvedValue(undefined);
			const Q = "How do I reset my password?";
			const ids = await t.run(async (ctx) => ({
				a: await mkConv(ctx, "thread_a"),
			}));
			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: Q,
				threadId: "thread_a",
				conversationId: ids.a,
			});
			await t.run(async (ctx) => {
				await ctx.db.insert("faqGapDigests", {
					organizationId: "org_a",
					periodStart: 1_000,
					periodEnd: 2_000,
					generatedAt: 3_000,
					items: [{ question: Q, count: 1, lastSeenAt: 1_500 }],
				});
			});

			await t.mutation(
				internal.system.eraseConversationExtras.eraseConversationExtras,
				{
					conversationId: ids.a,
					threadId: "thread_a",
					organizationId: "org_a",
					scrubDigests: true,
				},
			);
			await t.finishAllScheduledFunctions(() => undefined);
			await t.run(async (ctx) => ctx.db.query("faqGapDigests").collect());

			const after = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
				digests: await ctx.db.query("faqGapDigests").collect(),
			}));
			expect(after.rows).toHaveLength(0);
			expect(after.contributors).toHaveLength(0);
			expect(after.digests.flatMap((d) => d.items)).toHaveLength(0);
			deleteThread.mockRestore();
		});

		it("bounds per-question contributor tracking to the contributor limit", async () => {
			const t = setup();
			const Q = "How do I reset my password?";
			const limit = UNANSWERED_CONTRIBUTOR_LIMIT;
			const conversations = await t.run(async (ctx) => {
				const ids = [];
				for (let i = 0; i < limit + 5; i += 1) {
					ids.push(await mkConv(ctx, `thread_${i}`));
				}
				return ids;
			});
			for (let i = 0; i < limit + 5; i += 1) {
				await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
					organizationId: "org_a",
					question: Q,
					threadId: `thread_${i}`,
					conversationId: conversations[i],
				});
			}

			const state = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(state.contributors).toHaveLength(limit);
			expect(state.rows[0].count).toBe(limit);
		});

		it("rejects contributions without contributor identity", async () => {
			const t = setup();
			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: "How do I reset my password?",
			});
			const rows = await t.run((ctx) =>
				ctx.db.query("unansweredQuestions").collect(),
			);
			expect(rows).toHaveLength(0);
		});
	});

	describe("preventing in-flight writes after erasure", () => {
		it("drops contributions recorded before erasure and rejects writes ordered after it", async () => {
			const t = setup();
			const deleteThread = vi
				.spyOn(supportAgent, "deleteThreadAsync")
				.mockResolvedValue(undefined);
			const Q = "How do I reset my password?";
			const ids = await t.run(async (ctx) => ({
				a: await mkConv(ctx, "thread_a"),
			}));

			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: Q,
				threadId: "thread_a",
				conversationId: ids.a,
			});

			await t.mutation(
				internal.system.eraseConversationExtras.eraseConversationExtras,
				{
					conversationId: ids.a,
					threadId: "thread_a",
					organizationId: "org_a",
				},
			);
			await t.finishAllScheduledFunctions(() => undefined);

			const erased = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
				tombstones: await ctx.db.query("erasedContributors").collect(),
			}));
			expect(erased.rows).toHaveLength(0);
			expect(erased.contributors).toHaveLength(0);
			expect(erased.tombstones.length).toBeGreaterThan(0);

			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: Q,
				threadId: "thread_a",
				conversationId: ids.a,
			});

			const after = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(after.rows).toHaveLength(0);
			expect(after.contributors).toHaveLength(0);
			deleteThread.mockRestore();
		});
	});

	describe("legacy unansweredQuestions records", () => {
		it("handles unmatchable legacy rows conservatively without claiming attribution", async () => {
			const t = setup();
			await t.run(async (ctx) => {
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: "Legacy question?",
					normalizedQuestion: "legacy question",
					weekStart: 1_000,
					count: 3,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
				});
			});
			const conversationId = await t.run(async (ctx) =>
				mkConv(ctx, "thread_a"),
			);

			const done = await t.run((ctx) =>
				eraseUnansweredPage(ctx, {
					conversationId,
					threadId: "thread_a",
					organizationId: "org_a",
				}),
			);
			expect(done.done).toBe(true);
			expect(done.deleted).toBe(0);

			const rows = await t.run((ctx) =>
				ctx.db.query("unansweredQuestions").collect(),
			);
			expect(rows).toHaveLength(1);
			expect(rows[0].count).toBe(3);
		});

		it("deletes a legacy row when its known identity matches the erased conversation", async () => {
			const t = setup();
			const ids = await t.run(async (ctx) => {
				const conversationId = await mkConv(ctx, "thread_a");
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: "Legacy question?",
					normalizedQuestion: "legacy question",
					weekStart: 1_000,
					count: 3,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
					threadId: "thread_a",
					conversationId,
				});
				return { conversationId };
			});

			const done = await t.run((ctx) =>
				eraseUnansweredPage(ctx, {
					conversationId: ids.conversationId,
					threadId: "thread_a",
					organizationId: "org_a",
				}),
			);
			expect(done.deleted).toBe(1);
			const rows = await t.run((ctx) =>
				ctx.db.query("unansweredQuestions").collect(),
			);
			expect(rows).toHaveLength(0);
		});

		it("preserves legacy untracked count when a tracked contributor is added and later erased", async () => {
			const t = setup();
			const Q = "Legacy question?";
			const ids = await t.run(async (ctx) => {
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: Q,
					normalizedQuestion: "legacy question",
					weekStart: startOfWeekForTest(Date.now()),
					count: 3,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
				});
				return { conversationId: await mkConv(ctx, "thread_new") };
			});

			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: Q,
				threadId: "thread_new",
				conversationId: ids.conversationId,
			});

			const mid = await t.run((ctx) =>
				ctx.db.query("unansweredQuestions").first(),
			);
			expect(mid?.count).toBe(4);
			expect(mid?.untrackedCount).toBe(3);
			expect(mid?.legacyAttribution).toBe(true);

			await t.run((ctx) =>
				eraseUnansweredPage(ctx, {
					conversationId: ids.conversationId,
					threadId: "thread_new",
					organizationId: "org_a",
				}),
			);

			const after = await t.run((ctx) =>
				ctx.db.query("unansweredQuestions").first(),
			);
			expect(after?.count).toBe(3);
			expect(after?.untrackedCount).toBe(3);
		});
	});

	describe("legacy backfill migration", () => {
		it("marks legacy rows conservatively, preserves counts, and fabricates no contributors", async () => {
			const t = setup();
			await t.run(async (ctx) => {
				const conversationId = await mkConv(ctx, "thread_a");
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: "Legacy one?",
					normalizedQuestion: "legacy one",
					weekStart: 1_000,
					count: 5,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
					threadId: "thread_a",
					conversationId,
				});
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: "Legacy two?",
					normalizedQuestion: "legacy two",
					weekStart: 1_000,
					count: 1,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
				});
			});

			const first = await t.mutation(
				internal.system.migrations.backfillUnansweredContributors,
				{},
			);
			expect(first.patched).toBe(2);
			expect(first.done).toBe(true);

			const state = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(state.contributors).toHaveLength(0);
			for (const row of state.rows) {
				expect(row.legacyAttribution).toBe(true);
				expect(row.untrackedCount).toBe(row.count);
			}

			const second = await t.mutation(
				internal.system.migrations.backfillUnansweredContributors,
				{},
			);
			expect(second.patched).toBe(0);
			expect(second.skipped).toBe(2);
		});
	});
});
