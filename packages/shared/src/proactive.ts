export const PROACTIVE_TRIGGER_TYPES = ["page", "dwell", "intent"] as const;

export type ProactiveTriggerType = (typeof PROACTIVE_TRIGGER_TYPES)[number];

export const PROACTIVE_ACTIONS = ["prompt", "open-chat"] as const;

export type ProactiveAction = (typeof PROACTIVE_ACTIONS)[number];

export const DEFAULT_PROACTIVE_ACTION: ProactiveAction = "prompt";

export const DEFAULT_PROACTIVE_MAX_PER_SESSION = 1;

export type ProactiveTriggerMatch = {
	url?: string;
	afterMs?: number;
	keywords?: string[];
};

export type ProactiveTriggerLimits = {
	maxPerSession?: number;
	cooldownMs?: number;
};

export type ProactiveTrigger = {
	id?: string;
	type: ProactiveTriggerType;
	match?: ProactiveTriggerMatch;
	message: string;
	action?: ProactiveAction;
	limits?: ProactiveTriggerLimits;
};

export type ProactiveSignal = {
	pageUrl: string;
	pageTitle?: string;
	dwellMs: number;
	nowMs: number;
};

export type ProactiveFireRecord = {
	count: number;
	lastFiredAtMs: number;
};

export type ProactiveFireState = Record<string, ProactiveFireRecord>;

export type ProactivePrompt = {
	key: string;
	message: string;
	action: ProactiveAction;
};

export const proactiveTriggerKey = (
	trigger: ProactiveTrigger,
	index: number,
): string => {
	const id = trigger.id?.trim();
	return id ? id : `proactive-${index}`;
};

const escapeRegExp = (value: string): string =>
	value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const matchesUrlPattern = (pattern: string, url: string): boolean => {
	const trimmed = pattern.trim();
	if (!trimmed) return false;
	if (!trimmed.includes("*")) return url.includes(trimmed);
	const source = trimmed.split("*").map(escapeRegExp).join(".*");
	try {
		return new RegExp(`^${source}$`, "i").test(url);
	} catch {
		return false;
	}
};

const matchesIntentKeywords = (
	keywords: string[] | undefined,
	haystack: string,
): boolean => {
	if (!keywords || keywords.length === 0) return false;
	const normalized = haystack.toLowerCase();
	return keywords.some((keyword) => {
		const trimmed = keyword.trim().toLowerCase();
		return trimmed.length > 0 && normalized.includes(trimmed);
	});
};

export const isProactiveTriggerMatch = (
	trigger: ProactiveTrigger,
	signal: ProactiveSignal,
): boolean => {
	const match = trigger.match;
	if (trigger.type === "page") {
		const pattern = match?.url?.trim();
		if (!pattern) return false;
		return matchesUrlPattern(pattern, signal.pageUrl);
	}
	if (trigger.type === "dwell") {
		const afterMs = match?.afterMs ?? 0;
		return signal.dwellMs >= Math.max(0, afterMs);
	}
	const haystack = `${signal.pageUrl} ${signal.pageTitle ?? ""}`;
	return matchesIntentKeywords(match?.keywords, haystack);
};

export const canFireProactive = (
	trigger: ProactiveTrigger,
	key: string,
	state: ProactiveFireState,
	nowMs: number,
): boolean => {
	const maxPerSession =
		trigger.limits?.maxPerSession ?? DEFAULT_PROACTIVE_MAX_PER_SESSION;
	if (maxPerSession <= 0) return false;
	const record = state[key];
	if (record && record.count >= maxPerSession) return false;
	const cooldownMs = trigger.limits?.cooldownMs ?? 0;
	if (record && cooldownMs > 0 && nowMs - record.lastFiredAtMs < cooldownMs) {
		return false;
	}
	return true;
};

export const recordProactiveFire = (
	state: ProactiveFireState,
	key: string,
	nowMs: number,
): ProactiveFireState => ({
	...state,
	[key]: {
		count: (state[key]?.count ?? 0) + 1,
		lastFiredAtMs: nowMs,
	},
});
