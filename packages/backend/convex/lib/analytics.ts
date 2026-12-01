export const ANALYTICS_DAY_MS = 24 * 60 * 60 * 1000;

export const ANALYTICS_RANGE_DAYS = [7, 30, 90] as const;

export type AnalyticsRangeDays = (typeof ANALYTICS_RANGE_DAYS)[number];

export const ANALYTICS_TOP_ITEMS = 8;

export const ANALYTICS_PAGE_SIZE = 256;

export const ANALYTICS_METRICS = [
	"conversations",
	"messages",
	"answers",
	"escalations",
	"resolutions",
] as const;

export type AnalyticsMetricKey = (typeof ANALYTICS_METRICS)[number];

export type AnalyticsTotals = Record<AnalyticsMetricKey, number>;

export const emptyAnalyticsTotals = (): AnalyticsTotals => ({
	conversations: 0,
	messages: 0,
	answers: 0,
	escalations: 0,
	resolutions: 0,
});

export const ANALYTICS_INTENTS = [
	{
		key: "billing",
		label: "Billing & payments",
		keywords: [
			"billing",
			"bill",
			"invoice",
			"payment",
			"pay",
			"paid",
			"refund",
			"refunded",
			"charge",
			"charged",
			"subscription",
			"price",
			"pricing",
			"cost",
			"fee",
			"receipt",
			"tax",
			"upi",
			"paisa",
			"paise",
			"bhugtan",
		],
	},
	{
		key: "account",
		label: "Account access",
		keywords: [
			"account",
			"password",
			"login",
			"otp",
			"2fa",
			"username",
			"verification",
			"verify",
			"locked",
			"profile",
			"signin",
			"reset",
		],
	},
	{
		key: "technical",
		label: "Technical issues",
		keywords: [
			"error",
			"bug",
			"crash",
			"broken",
			"slow",
			"loading",
			"integration",
			"api",
			"widget",
			"embed",
			"browser",
			"app",
			"kharab",
			"problem",
			"issue",
		],
	},
	{
		key: "orders",
		label: "Orders & delivery",
		keywords: [
			"order",
			"shipping",
			"shipment",
			"delivery",
			"tracking",
			"track",
			"package",
			"return",
			"exchange",
			"warranty",
			"courier",
			"dispatch",
			"parcel",
		],
	},
	{
		key: "policy",
		label: "Policies & privacy",
		keywords: [
			"policy",
			"privacy",
			"terms",
			"gdpr",
			"dpdp",
			"retention",
			"compliance",
			"security",
			"legal",
		],
	},
	{
		key: "handoff",
		label: "Human handoff",
		keywords: [
			"human",
			"agent",
			"representative",
			"phone",
			"call",
			"live person",
			"support team",
			"customer care",
			"madad",
			"insaan",
		],
	},
	{
		key: "how_to",
		label: "How-to & setup",
		keywords: [
			"setup",
			"configure",
			"configuration",
			"guide",
			"tutorial",
			"documentation",
			"docs",
			"steps",
			"process",
		],
	},
] as const;

export type AnalyticsIntentKey =
	| (typeof ANALYTICS_INTENTS)[number]["key"]
	| "general";

export const FALLBACK_INTENT = {
	key: "general",
	label: "General questions",
} as const;

export const ANALYTICS_INTENT_KEYS = [
	...ANALYTICS_INTENTS.map((intent) => intent.key),
	FALLBACK_INTENT.key,
] as const;

const PHRASE_SPLIT = /[^\p{L}\p{N}]+/gu;

const normalizeText = (value: string) =>
	value.toLowerCase().replace(PHRASE_SPLIT, " ").replace(/\s+/g, " ").trim();

const matchesKeyword = (text: string, tokens: string[], keyword: string) => {
	if (keyword.includes(" ")) return ` ${text} `.includes(` ${keyword} `);
	if (tokens.includes(keyword)) return true;
	if (keyword.length < 4) return false;
	return tokens.some(
		(token) => token.startsWith(keyword) && token.length <= keyword.length + 2,
	);
};

export const classifyIntent = (
	prompt: string,
): { key: AnalyticsIntentKey; label: string } => {
	const text = normalizeText(prompt);
	const tokens = text.length > 0 ? text.split(" ") : [];
	let best: { key: AnalyticsIntentKey; label: string; score: number } | null =
		null;

	for (const intent of ANALYTICS_INTENTS) {
		const score = intent.keywords.reduce(
			(total, keyword) =>
				total + (matchesKeyword(text, tokens, keyword) ? 1 : 0),
			0,
		);
		if (score > 0 && (!best || score > best.score)) {
			best = { key: intent.key, label: intent.label, score };
		}
	}

	return best
		? { key: best.key, label: best.label }
		: { key: FALLBACK_INTENT.key, label: FALLBACK_INTENT.label };
};

export const startOfUtcDay = (timestamp: number) => {
	const date = new Date(timestamp);
	return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};

export const analyticsCounterKey = (value: string) =>
	value.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 180) || "unknown";

export const analyticsCounterLabel = (value: string) =>
	value.replace(/\s+/g, " ").trim().slice(0, 140) || "Untitled document";
