import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import { internal } from "../_generated/api";
import schema from "../schema";
import { supportAgent } from "../system/ai/agents/supportAgent";
import { eraseUnansweredPage } from "../system/eraseConversationExtras";

const modules = import.meta.glob(["../**/*.ts", "!../**/*.test.ts"]);
const setup = () => convexTest(schema, modules);

const period = { periodStart: 1_000, periodEnd: 2_000 };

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

		expect(done).toEqual({ done: true, deleted: 1 });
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
});
