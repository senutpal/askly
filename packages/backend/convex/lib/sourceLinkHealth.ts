import { v } from "convex/values";

export const SOURCE_LINK_HEALTH_STATUSES = [
	"unknown",
	"ok",
	"broken",
	"no-link",
] as const;

export type SourceLinkHealth = (typeof SOURCE_LINK_HEALTH_STATUSES)[number];

export type SourceLinkHealthSnapshot = {
	ok: number;
	broken: number;
	unknown: number;
	noLink: number;
};

export const SOURCE_LINK_CHECK_TIMEOUT_MS = 8_000;

export const LINK_CHECK_USER_AGENT = "AsklyBot/1.0 (+https://askly.app/bot)";

export const isSourceLinkCheckable = (url: string | undefined): boolean => {
	if (!url) return false;
	try {
		const parsed = new URL(url);
		return parsed.protocol === "http:" || parsed.protocol === "https:";
	} catch {
		return false;
	}
};

export const classifyLinkCheck = (
	httpStatus: number | undefined,
	error: string | undefined,
): SourceLinkHealth => {
	if (error) return "broken";
	if (httpStatus === undefined) return "unknown";
	if (httpStatus >= 200 && httpStatus < 400) return "ok";
	return "broken";
};

export const emptySourceLinkHealthSnapshot = (): SourceLinkHealthSnapshot => ({
	ok: 0,
	broken: 0,
	unknown: 0,
	noLink: 0,
});

export const summarizeSourceLinkHealth = (
	healths: SourceLinkHealth[],
): SourceLinkHealthSnapshot => {
	const snapshot = emptySourceLinkHealthSnapshot();
	for (const health of healths) {
		if (health === "ok") snapshot.ok += 1;
		else if (health === "broken") snapshot.broken += 1;
		else if (health === "no-link") snapshot.noLink += 1;
		else snapshot.unknown += 1;
	}
	return snapshot;
};

export const sourceLinkHealthValidator = v.union(
	v.literal("unknown"),
	v.literal("ok"),
	v.literal("broken"),
	v.literal("no-link"),
);

export const sourceLinkHealthFields = {
	organizationId: v.string(),
	url: v.string(),
	status: sourceLinkHealthValidator,
	httpStatus: v.optional(v.number()),
	error: v.optional(v.string()),
	lastCheckedAt: v.number(),
	lastOkAt: v.optional(v.number()),
};
