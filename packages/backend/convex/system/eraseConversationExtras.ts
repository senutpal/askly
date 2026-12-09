import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { UNANSWERED_ERASE_BATCH } from "../lib/faqGaps";
import { recomputeUnansweredAggregate } from "../lib/unansweredContributorStore";
import { writeErasedContributorTombstone } from "../lib/unansweredContributorTombs";
import {
	matchesContributorTarget,
	matchesLegacyTarget,
	type UnansweredContributor,
} from "../lib/unansweredContributorTypes";
import { supportAgent } from "./ai/agents/supportAgent";
import { completeErasureStage, touchErasureJob } from "./erasureJobs";

const HANDOFF_ERASE_BATCH = 16;
const CSAT_ERASE_BATCH = 16;

interface ExtrasTarget {
	conversationId: Id<"conversations">;
	threadId: string;
	organizationId: string;
}

const eraseHandoffPage = async (ctx: MutationCtx, target: ExtrasTarget) => {
	const byConversation = await ctx.db
		.query("handoffPackets")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(HANDOFF_ERASE_BATCH);
	const byThread = await ctx.db
		.query("handoffPackets")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(HANDOFF_ERASE_BATCH);
	const packets = new Map(
		[...byConversation, ...byThread].map((packet) => [packet._id, packet]),
	);
	for (const packet of packets.values()) {
		await ctx.db.delete(packet._id);
	}
	const remainingConversation = await ctx.db
		.query("handoffPackets")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(1);
	const remainingThread = await ctx.db
		.query("handoffPackets")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(1);
	return remainingConversation.length === 0 && remainingThread.length === 0;
};

const eraseCsatPage = async (ctx: MutationCtx, target: ExtrasTarget) => {
	const index = "by_organization_and_conversation_and_kind_and_target" as const;
	const ratings = await ctx.db
		.query("csatRatings")
		.withIndex(index, (q) =>
			q
				.eq("organizationId", target.organizationId)
				.eq("conversationId", target.conversationId),
		)
		.take(CSAT_ERASE_BATCH);
	for (const rating of ratings) {
		await ctx.db.delete(rating._id);
	}
	const remaining = await ctx.db
		.query("csatRatings")
		.withIndex(index, (q) =>
			q
				.eq("organizationId", target.organizationId)
				.eq("conversationId", target.conversationId),
		)
		.take(1);
	return remaining.length === 0;
};

export const eraseUnansweredPage = async (
	ctx: MutationCtx,
	target: ExtrasTarget,
): Promise<{
	done: boolean;
	deleted: number;
	changed: number;
	scrubbed: number;
}> => {
	await writeErasedContributorTombstone(ctx, target);
	let deleted = 0;
	let changed = 0;
	let scrubbed = 0;
	const affected = new Set<Id<"unansweredQuestions">>();

	const legacyByConversation = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(UNANSWERED_ERASE_BATCH);
	const legacyByThread = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(UNANSWERED_ERASE_BATCH);
	const legacyRows = new Map<
		Id<"unansweredQuestions">,
		Doc<"unansweredQuestions">
	>();
	for (const row of [...legacyByConversation, ...legacyByThread]) {
		if (!matchesLegacyTarget(row, target)) continue;
		legacyRows.set(row._id, row);
	}
	for (const row of legacyRows.values()) {
		const patch: { conversationId?: undefined; threadId?: undefined } = {};
		if (row.conversationId === target.conversationId) {
			patch.conversationId = undefined;
		}
		if (row.threadId === target.threadId) {
			patch.threadId = undefined;
		}
		if (Object.keys(patch).length > 0) {
			await ctx.db.patch(row._id, patch);
			scrubbed += 1;
		}
		affected.add(row._id);
	}

	const contributorsByConversation = await ctx.db
		.query("unansweredQuestionContributors")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(UNANSWERED_ERASE_BATCH);
	const contributorsByThread = await ctx.db
		.query("unansweredQuestionContributors")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(UNANSWERED_ERASE_BATCH);
	const contributorRows = new Map<string, UnansweredContributor>();
	for (const row of [...contributorsByConversation, ...contributorsByThread]) {
		if (!matchesContributorTarget(row, target)) continue;
		contributorRows.set(row._id, row);
	}
	for (const contributor of contributorRows.values()) {
		const parent = await ctx.db.get(contributor.unansweredQuestionId);
		await ctx.db.delete(contributor._id);
		changed += 1;
		if (!parent) continue;
		affected.add(parent._id);
	}

	for (const questionId of affected) {
		const result = await recomputeUnansweredAggregate(ctx, questionId, {
			afterErasure: true,
		});
		if (result.deleted) {
			deleted += 1;
		} else if (legacyRows.has(questionId)) {
			scrubbed += 1;
		}
	}

	const remainingLegacyConversation = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(1);
	const remainingLegacyThread = await ctx.db
		.query("unansweredQuestions")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(1);
	const remainingContributorConversation = await ctx.db
		.query("unansweredQuestionContributors")
		.withIndex("by_conversation_id", (q) =>
			q.eq("conversationId", target.conversationId),
		)
		.take(1);
	const remainingContributorThread = await ctx.db
		.query("unansweredQuestionContributors")
		.withIndex("by_thread_id", (q) => q.eq("threadId", target.threadId))
		.take(1);

	const done =
		remainingLegacyConversation.length === 0 &&
		remainingLegacyThread.length === 0 &&
		remainingContributorConversation.length === 0 &&
		remainingContributorThread.length === 0;
	return { done, deleted, changed, scrubbed };
};

export const eraseConversationExtras = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		threadId: v.string(),
		organizationId: v.string(),
		jobId: v.optional(v.id("erasureJobs")),
		scrubDigests: v.optional(v.boolean()),
		digestCursor: v.optional(v.number()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const target: ExtrasTarget = {
			conversationId: args.conversationId,
			threadId: args.threadId,
			organizationId: args.organizationId,
		};
		const handoffDone = await eraseHandoffPage(ctx, target);
		const csatDone = await eraseCsatPage(ctx, target);
		const unanswered = await eraseUnansweredPage(ctx, target);
		const scrubNeeded =
			args.scrubDigests === true ||
			unanswered.deleted > 0 ||
			unanswered.changed > 0 ||
			unanswered.scrubbed > 0;
		const continuation = {
			conversationId: args.conversationId,
			threadId: args.threadId,
			organizationId: args.organizationId,
			jobId: args.jobId,
			scrubDigests: scrubNeeded,
			digestCursor: args.digestCursor,
		};
		if (!handoffDone || !csatDone || !unanswered.done) {
			await touchErasureJob(ctx, args.jobId);
			await ctx.scheduler.runAfter(
				0,
				internal.system.eraseConversationExtras.eraseConversationExtras,
				continuation,
			);
			return null;
		}

		if (scrubNeeded) {
			const digestScrub = await ctx.runMutation(
				internal.system.faqGaps.scrubOrganizationDigests,
				{
					organizationId: target.organizationId,
					cursor: args.digestCursor,
				},
			);
			if (digestScrub.more && digestScrub.nextCursor !== null) {
				await touchErasureJob(ctx, args.jobId);
				await ctx.scheduler.runAfter(
					0,
					internal.system.eraseConversationExtras.eraseConversationExtras,
					{ ...continuation, digestCursor: digestScrub.nextCursor },
				);
				return null;
			}
		}

		await supportAgent.deleteThreadAsync(ctx, { threadId: args.threadId });
		if (args.jobId) {
			await completeErasureStage(ctx, args.jobId, "extras");
		}
		return null;
	},
});
