import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";
import { scheduleConversationExtrasErase } from "./eraseConversationExtras";

const DEFAULT_BATCH = 50;

function readDays(name: string, fallback: number): number {
	const raw = process.env[name];
	const parsed = Number(raw);
	if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
	return Math.floor(parsed);
}

function toDaysMs(days: number): number {
	return days * 24 * 60 * 60 * 1000;
}

export const cleanupRetention = internalMutation({
	args: {
		conversationsDays: v.optional(v.number()),
		analyticsDays: v.optional(v.number()),
		batchSize: v.optional(v.number()),
	},
	returns: v.object({
		scannedConversations: v.number(),
		deletedConversations: v.number(),
		scannedAnalytics: v.number(),
		deletedAnalytics: v.number(),
	}),
	handler: async (ctx, args) => {
		const conversationsDays =
			args.conversationsDays ??
			readDays("ASKLY_RETENTION_CONVERSATIONS_DAYS", 0);
		const analyticsDays =
			args.analyticsDays ?? readDays("ASKLY_RETENTION_ANALYTICS_DAYS", 0);
		const batch = args.batchSize ?? DEFAULT_BATCH;

		let scannedConversations = 0;
		let deletedConversations = 0;
		let scannedAnalytics = 0;
		let deletedAnalytics = 0;

		if (conversationsDays > 0) {
			const cutoff = Date.now() - toDaysMs(conversationsDays);
			const conversations = await ctx.db.query("conversations").take(batch);
			scannedConversations = conversations.length;

			for (const conversation of conversations) {
				if (conversation._creationTime >= cutoff) continue;

				await ctx.scheduler.runAfter(
					0,
					internal.system.voiceErasure.eraseVoiceConversation,
					{ conversationId: conversation._id },
				);

				await scheduleConversationExtrasErase(ctx, conversation);

				await ctx.db.delete(conversation._id);
				deletedConversations += 1;

				const session = await ctx.db.get(conversation.contactSessionId);
				if (session) {
					const remaining = await ctx.db
						.query("conversations")
						.withIndex("by_contact_session_id", (q) =>
							q.eq("contactSessionId", session._id),
						)
						.first();
					if (!remaining) {
						await ctx.scheduler.runAfter(
							0,
							internal.system.voiceErasure.eraseVoiceSession,
							{ contactSessionId: session._id },
						);
						await ctx.db.delete(session._id);
					}
				}
			}
		}

		if (analyticsDays > 0) {
			const cutoff = Date.now() - toDaysMs(analyticsDays);
			const daily = await ctx.db.query("analyticsDaily").take(batch);
			scannedAnalytics += daily.length;
			for (const row of daily) {
				if (row.day >= cutoff) continue;
				await ctx.db.delete(row._id);
				deletedAnalytics += 1;
			}

			const counters = await ctx.db.query("analyticsCounters").take(batch);
			scannedAnalytics += counters.length;
			for (const row of counters) {
				if (row.day >= cutoff) continue;
				await ctx.db.delete(row._id);
				deletedAnalytics += 1;
			}

			const unanswered = await ctx.db.query("unansweredQuestions").take(batch);
			scannedAnalytics += unanswered.length;
			for (const row of unanswered) {
				if (row.lastSeenAt >= cutoff) continue;
				await ctx.db.delete(row._id);
				deletedAnalytics += 1;
			}

			const faqDigests = await ctx.db.query("faqGapDigests").take(batch);
			scannedAnalytics += faqDigests.length;
			for (const row of faqDigests) {
				if (row.periodEnd >= cutoff) continue;
				await ctx.db.delete(row._id);
				deletedAnalytics += 1;
			}
		}

		const shouldContinue = conversationsDays > 0 || analyticsDays > 0;

		if (shouldContinue && (deletedConversations > 0 || deletedAnalytics > 0)) {
			await ctx.scheduler.runAfter(
				0,
				internal.system.retention.cleanupRetention,
				{
					conversationsDays,
					analyticsDays,
					batchSize: batch,
				},
			);
		}

		return {
			scannedConversations,
			deletedConversations,
			scannedAnalytics,
			deletedAnalytics,
		};
	},
});
