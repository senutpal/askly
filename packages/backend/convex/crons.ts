import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
	"fail stale crawl jobs",
	{ minutes: 15 },
	internal.system.maintenance.failStaleCrawlJobs,
);

crons.interval(
	"cleanup expired contact sessions",
	{ hours: 6 },
	internal.system.maintenance.cleanupExpiredContactSessions,
);

crons.interval(
	"retry stale erasure jobs",
	{ minutes: 30 },
	internal.system.erasureJobs.retryStaleErasureJobs,
);

crons.interval(
	"cleanup old crawl data",
	{ hours: 1 },
	internal.system.maintenance.cleanupOldCrawlData,
);

crons.interval(
	"cleanup rate limit buckets",
	{ hours: 1 },
	internal.system.maintenance.cleanupRateLimits,
);

crons.interval(
	"cleanup expired widget challenges",
	{ minutes: 30 },
	internal.system.maintenance.cleanupExpiredChallenges,
);

crons.interval(
	"cleanup expired voice call tickets",
	{ hours: 6 },
	internal.system.voiceCleanup.cleanupVoiceCallTickets,
	{},
);

crons.daily(
	"cleanup old voice merges",
	{ hourUTC: 4, minuteUTC: 30 },
	internal.system.voiceCleanup.cleanupVoiceMerges,
	{},
);

crons.interval(
	"reconcile conversation stats",
	{ hours: 1 },
	internal.system.maintenance.reconcileConversationStats,
	{},
);

crons.interval(
	"re-embed stale knowledge bases",
	{ minutes: 5 },
	internal.system.reembed.scheduleReembeds,
	{},
);

crons.weekly(
	"generate weekly faq gap digests",
	{ dayOfWeek: "monday", hourUTC: 9, minuteUTC: 0 },
	internal.system.faqGaps.generateWeeklyDigests,
	{},
);

crons.daily(
	"cleanup retained data",
	{ hourUTC: 3, minuteUTC: 0 },
	internal.system.retention.cleanupRetention,
	{},
);

export default crons;
