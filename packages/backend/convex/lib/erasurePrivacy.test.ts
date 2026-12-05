import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import schema from "../schema";
import { supportAgent } from "../system/ai/agents/supportAgent";
import { eraseUnansweredPage } from "../system/eraseConversationExtras";
import { UNANSWERED_CONTRIBUTOR_LIMIT } from "./faqGaps";
import { applyContribution } from "./unansweredContributors";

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

		expect(done).toMatchObject({ done: true, deleted: 1, changed: 0 });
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

		it("tracks contributors beyond UNANSWERED_CONTRIBUTOR_LIMIT without silent loss", async () => {
			const t = setup();
			const Q = "How do I reset my password?";
			const limit = UNANSWERED_CONTRIBUTOR_LIMIT;
			const extra = 5;
			const total = limit + extra;
			const conversations = await t.run(async (ctx) => {
				const ids = [];
				for (let i = 0; i < total; i += 1) {
					ids.push(await mkConv(ctx, `thread_${i}`));
				}
				return ids;
			});
			for (let i = 0; i < total; i += 1) {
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
			expect(state.contributors).toHaveLength(total);
			expect(state.rows[0].count).toBe(total);
			expect(state.rows[0].untrackedCount).toBe(0);
			expect(
				state.contributors.find((c) => c.threadId === `thread_${total - 1}`),
			).toBeDefined();
		});

		it("erases a contributor recorded beyond the contributor limit without losing counts", async () => {
			const t = setup();
			const Q = "How do I reset my password?";
			const limit = UNANSWERED_CONTRIBUTOR_LIMIT;
			const total = limit + 1;
			const conversations = await t.run(async (ctx) => {
				const ids = [];
				for (let i = 0; i < total; i += 1) {
					ids.push(await mkConv(ctx, `thread_${i}`));
				}
				return ids;
			});
			for (let i = 0; i < total; i += 1) {
				await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
					organizationId: "org_a",
					question: Q,
					threadId: `thread_${i}`,
					conversationId: conversations[i],
				});
			}

			const erasedIndex = total - 1;
			const done = await t.run((ctx) =>
				eraseUnansweredPage(ctx, {
					conversationId: conversations[erasedIndex],
					threadId: `thread_${erasedIndex}`,
					organizationId: "org_a",
				}),
			);
			expect(done.done).toBe(true);

			const after = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(after.rows).toHaveLength(1);
			expect(after.rows[0].count).toBe(limit);
			expect(after.contributors).toHaveLength(limit);
			expect(
				after.contributors.some((c) => c.threadId === `thread_${erasedIndex}`),
			).toBe(false);

			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: Q,
				threadId: `thread_${erasedIndex}`,
				conversationId: conversations[erasedIndex],
			});
			const late = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(late.rows[0].count).toBe(limit);
			expect(late.contributors).toHaveLength(limit);
		});

		it("removes every contributor in bounded batches when clearing an aggregate", async () => {
			const t = setup();
			const Q = "How do I reset my password?";
			const total = UNANSWERED_CONTRIBUTOR_LIMIT + 10;
			const conversations = await t.run(async (ctx) => {
				const ids = [];
				for (let i = 0; i < total; i += 1) {
					ids.push(await mkConv(ctx, `thread_${i}`));
				}
				return ids;
			});
			for (let i = 0; i < total; i += 1) {
				await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
					organizationId: "org_a",
					question: Q,
					threadId: `thread_${i}`,
					conversationId: conversations[i],
				});
			}

			for (let i = 0; i < total; i += 1) {
				await t.run((ctx) =>
					eraseUnansweredPage(ctx, {
						conversationId: conversations[i],
						threadId: `thread_${i}`,
						organizationId: "org_a",
					}),
				);
			}
			const state = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(state.rows).toHaveLength(0);
			expect(state.contributors).toHaveLength(0);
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

		it("erasing identity on a legacy aggregate retains other visitors", async () => {
			const t = setup();
			const Q = "How do I reset my password?";
			const NORMALIZED = "how do i reset my password";
			const ids = await t.run(async (ctx) => {
				const conversationX = await mkConv(ctx, "thread_x");
				const conversationY = await mkConv(ctx, "thread_y");
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: Q,
					normalizedQuestion: NORMALIZED,
					weekStart: startOfWeekForTest(Date.now()),
					count: 1,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
					threadId: "thread_x",
					conversationId: conversationX,
				});
				return { conversationX, conversationY };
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
			await record(
				"thread_x",
				ids.conversationX,
				"How do I reset my password?!",
			);
			await record("thread_y", ids.conversationY, "how do i reset my password");

			const before = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(before.rows).toHaveLength(1);
			expect(before.rows[0].count).toBe(3);
			expect(before.contributors).toHaveLength(2);

			const done = await t.run((ctx) =>
				eraseUnansweredPage(ctx, {
					conversationId: ids.conversationX,
					threadId: "thread_x",
					organizationId: "org_a",
				}),
			);
			expect(done.done).toBe(true);

			const after = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(after.rows).toHaveLength(1);
			expect(after.rows[0].count).toBe(1);
			expect(after.contributors).toHaveLength(1);
			expect(after.contributors[0].threadId).toBe("thread_y");
			expect(after.rows[0].conversationId).not.toBe(ids.conversationX);
			expect(after.rows[0].threadId).not.toBe("thread_x");
			expect(after.rows[0].question).toBe("how do i reset my password");
		});

		it("reports scrubbed legacy data even when the aggregate is retained", async () => {
			const t = setup();
			const Q = "How do I reset my password?";
			const NORMALIZED = "how do i reset my password";
			const ids = await t.run(async (ctx) => {
				const conversationX = await mkConv(ctx, "thread_x");
				const conversationY = await mkConv(ctx, "thread_y");
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: Q,
					normalizedQuestion: NORMALIZED,
					weekStart: startOfWeekForTest(Date.now()),
					count: 1,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
					threadId: "thread_x",
					conversationId: conversationX,
				});
				return { conversationX, conversationY };
			});

			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: Q,
				threadId: "thread_y",
				conversationId: ids.conversationY,
			});

			const result = await t.run((ctx) =>
				eraseUnansweredPage(ctx, {
					conversationId: ids.conversationX,
					threadId: "thread_x",
					organizationId: "org_a",
				}),
			);
			expect(result.deleted).toBe(0);
			expect(result.changed).toBe(0);
			expect(result.scrubbed).toBeGreaterThan(0);

			const rows = await t.run((ctx) =>
				ctx.db.query("unansweredQuestions").collect(),
			);
			expect(rows).toHaveLength(1);
			expect(rows[0].count).toBe(1);
		});

		it("scrubs digests when a retained legacy aggregate loses unattributable data", async () => {
			const t = setup();
			const deleteThread = vi
				.spyOn(supportAgent, "deleteThreadAsync")
				.mockResolvedValue(undefined);
			const Q = "How do I reset my password?";
			const NORMALIZED = "how do i reset my password";
			const weekStart = startOfWeekForTest(Date.now());
			const ids = await t.run(async (ctx) => {
				const conversationX = await mkConv(ctx, "thread_x");
				const conversationY = await mkConv(ctx, "thread_y");
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: Q,
					normalizedQuestion: NORMALIZED,
					weekStart,
					count: 1,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
					threadId: "thread_x",
					conversationId: conversationX,
				});
				return { conversationX, conversationY };
			});
			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: Q,
				threadId: "thread_y",
				conversationId: ids.conversationY,
			});
			await t.run(async (ctx) => {
				await ctx.db.insert("faqGapDigests", {
					organizationId: "org_a",
					periodStart: weekStart,
					periodEnd: weekStart + 7 * 86_400_000,
					generatedAt: 3_000,
					items: [{ question: Q, count: 2, lastSeenAt: 2_000 }],
				});
			});

			await t.mutation(
				internal.system.eraseConversationExtras.eraseConversationExtras,
				{
					conversationId: ids.conversationX,
					threadId: "thread_x",
					organizationId: "org_a",
				},
			);
			await t.finishAllScheduledFunctions(() => undefined);

			const after = await t.run(async (ctx) => ({
				rows: await ctx.db.query("unansweredQuestions").collect(),
				digests: await ctx.db.query("faqGapDigests").collect(),
			}));
			expect(after.rows).toHaveLength(1);
			expect(after.rows[0].count).toBe(1);
			expect(after.digests.flatMap((d) => d.items)).toEqual([
				{ question: Q, count: 1, lastSeenAt: after.rows[0].lastSeenAt },
			]);
			deleteThread.mockRestore();
		});

		it("rechecks the erasure tombstone inside the write transaction for late writes", async () => {
			const t = setup();
			const Q = "How do I reset my password?";
			const NORMALIZED = "how do i reset my password";
			const ids = await t.run(async (ctx) =>
				mkConv(ctx, "thread_a").then((conversationId) => ({
					conversationId,
				})),
			);

			await t.run((ctx) =>
				eraseUnansweredPage(ctx, {
					conversationId: ids.conversationId,
					threadId: "thread_a",
					organizationId: "org_a",
				}),
			);

			const late = await t.run(async (ctx) => {
				await applyContribution(ctx, {
					organizationId: "org_a",
					question: Q,
					normalizedQuestion: NORMALIZED,
					weekStart: startOfWeekForTest(Date.now()),
					seenAt: Date.now(),
					conversationId: ids.conversationId,
					threadId: "thread_a",
					contributorKey: "thread:thread_a",
				});
				return {
					rows: await ctx.db.query("unansweredQuestions").collect(),
					contributors: await ctx.db
						.query("unansweredQuestionContributors")
						.collect(),
				};
			});
			expect(late.rows).toHaveLength(0);
			expect(late.contributors).toHaveLength(0);
		});

		it("conservatively drops legacy untracked data and scrubs phrasing when the last tracked contributor is erased", async () => {
			const t = setup();
			const legacyPhrase = "Legacy QUESTION, exactly phrased?";
			const trackedPhrase = "LEGACY question exactly phrased!!!";
			const ids = await t.run(async (ctx) => {
				await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: legacyPhrase,
					normalizedQuestion: "legacy question exactly phrased",
					weekStart: startOfWeekForTest(Date.now()),
					count: 3,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
				});
				return { conversationId: await mkConv(ctx, "thread_new") };
			});

			await t.mutation(internal.system.faqGaps.recordUnansweredQuestion, {
				organizationId: "org_a",
				question: trackedPhrase,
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

			const rows = await t.run((ctx) =>
				ctx.db.query("unansweredQuestions").collect(),
			);
			const contributors = await t.run((ctx) =>
				ctx.db.query("unansweredQuestionContributors").collect(),
			);
			expect(rows).toHaveLength(0);
			expect(contributors).toHaveLength(0);
			for (const row of rows) {
				expect(row.question).not.toBe(trackedPhrase);
			}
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

		it("reconstructs untrackedCount without truncating contributors beyond the contributor limit", async () => {
			const t = setup();
			const limit = UNANSWERED_CONTRIBUTOR_LIMIT;
			const tracked = limit + 7;
			const legacyExtra = 4;
			await t.run(async (ctx) => {
				const conversationId = await mkConv(ctx, "thread_a");
				const questionId = await ctx.db.insert("unansweredQuestions", {
					organizationId: "org_a",
					question: "Legacy one?",
					normalizedQuestion: "legacy one",
					weekStart: 1_000,
					count: tracked + legacyExtra,
					firstSeenAt: 1_000,
					lastSeenAt: 2_000,
					threadId: "thread_a",
					conversationId,
				});
				for (let i = 0; i < tracked; i += 1) {
					await ctx.db.insert("unansweredQuestionContributors", {
						organizationId: "org_a",
						unansweredQuestionId: questionId,
						contributorKey: `thread:thread_${i}`,
						question: "Legacy one?",
						count: 1,
						firstSeenAt: 1_000,
						lastSeenAt: 2_000,
					});
				}
			});

			const result = await t.mutation(
				internal.system.migrations.backfillUnansweredContributors,
				{},
			);
			expect(result.patched).toBe(1);

			const state = await t.run(async (ctx) => ({
				row: await ctx.db.query("unansweredQuestions").first(),
				contributors: await ctx.db
					.query("unansweredQuestionContributors")
					.collect(),
			}));
			expect(state.contributors).toHaveLength(tracked);
			expect(state.row?.count).toBe(tracked + legacyExtra);
			expect(state.row?.untrackedCount).toBe(legacyExtra);
			expect(state.row?.legacyAttribution).toBe(true);
		});
	});
});
