export const ANSWER_METRICS_PAGE_SIZE = 512;

export type AnswerUsage = {
	promptTokens: number;
	completionTokens: number;
	totalTokens: number;
	reasoningTokens: number;
	cachedInputTokens: number;
};

export type AnswerMetric = {
	messageId: string;
	threadId: string;
	conversationId: string;
	organizationId: string;
	day: number;
	createdAt: number;
	model: string;
	provider: string;
	usage: AnswerUsage;
	latencyMs: number;
	costUsd: number;
	costPriced: boolean;
	answerFingerprint?: string;
	fingerprintVersion?: number;
	conflictDetected?: boolean;
	consistencyChecked?: boolean;
	conflictCount?: number;
	lastVerified?: number;
	sourceLinkHealth?: {
		ok: number;
		broken: number;
		unknown: number;
		noLink: number;
	};
	sourceLinkBrokenCount?: number;
};

export type AnswerMetricTotals = {
	answers: number;
	promptTokens: number;
	completionTokens: number;
	totalTokens: number;
	reasoningTokens: number;
	cachedInputTokens: number;
	costUsd: number;
	costPricedAnswers: number;
	latencyMsTotal: number;
	latencySamples: number;
};

export type ModelPricing = {
	inputPerMillionUsd: number;
	outputPerMillionUsd: number;
	cachedInputPerMillionUsd?: number;
};

export const MODEL_PRICING: Record<string, ModelPricing> = {
	"gemini-3.5-flash-lite": {
		inputPerMillionUsd: 0.1,
		outputPerMillionUsd: 0.4,
	},
	"gemini-4-hydrogen": { inputPerMillionUsd: 0.3, outputPerMillionUsd: 2.5 },
	"gemini-4-argon": { inputPerMillionUsd: 1.25, outputPerMillionUsd: 10 },
	"gemini-4-carbon": { inputPerMillionUsd: 3, outputPerMillionUsd: 15 },
	"gemini-2.5-flash": { inputPerMillionUsd: 0.3, outputPerMillionUsd: 2.5 },
	"gemini-2.5-pro": { inputPerMillionUsd: 1.25, outputPerMillionUsd: 10 },
	"gemini-2.0-flash": { inputPerMillionUsd: 0.1, outputPerMillionUsd: 0.4 },
	"gemini-1.5-flash": { inputPerMillionUsd: 0.075, outputPerMillionUsd: 0.3 },
	"gemini-1.5-pro": { inputPerMillionUsd: 1.25, outputPerMillionUsd: 5 },
	"gpt-6-luna": { inputPerMillionUsd: 0.5, outputPerMillionUsd: 2 },
	"gpt-6.1-terra": { inputPerMillionUsd: 1.25, outputPerMillionUsd: 10 },
	"gpt-6.2-sol": { inputPerMillionUsd: 2.5, outputPerMillionUsd: 10 },
	"gpt-6.2-astra": { inputPerMillionUsd: 5, outputPerMillionUsd: 15 },
	"gpt-4o": { inputPerMillionUsd: 2.5, outputPerMillionUsd: 10 },
	"gpt-4o-mini": { inputPerMillionUsd: 0.15, outputPerMillionUsd: 0.6 },
	"gpt-4.1": { inputPerMillionUsd: 2, outputPerMillionUsd: 8 },
	"gpt-4.1-mini": { inputPerMillionUsd: 0.4, outputPerMillionUsd: 1.6 },
	"gpt-4.1-nano": { inputPerMillionUsd: 0.1, outputPerMillionUsd: 0.4 },
	o3: { inputPerMillionUsd: 2, outputPerMillionUsd: 8 },
	"o4-mini": { inputPerMillionUsd: 1.1, outputPerMillionUsd: 4.4 },
	"claude-sonnet-5-5": { inputPerMillionUsd: 3, outputPerMillionUsd: 15 },
	"claude-sonnet-4": { inputPerMillionUsd: 3, outputPerMillionUsd: 15 },
	"claude-sonnet-4-5": { inputPerMillionUsd: 3, outputPerMillionUsd: 15 },
	"claude-opus-4": { inputPerMillionUsd: 15, outputPerMillionUsd: 75 },
	"claude-haiku-4": { inputPerMillionUsd: 0.8, outputPerMillionUsd: 4 },
	"claude-3-5-sonnet": { inputPerMillionUsd: 3, outputPerMillionUsd: 15 },
	"claude-3-5-haiku": { inputPerMillionUsd: 0.8, outputPerMillionUsd: 4 },
};

const UNKNOWN_MODEL = "unknown";

export const emptyAnswerUsage = (): AnswerUsage => ({
	promptTokens: 0,
	completionTokens: 0,
	totalTokens: 0,
	reasoningTokens: 0,
	cachedInputTokens: 0,
});

export const emptyAnswerMetricTotals = (): AnswerMetricTotals => ({
	answers: 0,
	promptTokens: 0,
	completionTokens: 0,
	totalTokens: 0,
	reasoningTokens: 0,
	cachedInputTokens: 0,
	costUsd: 0,
	costPricedAnswers: 0,
	latencyMsTotal: 0,
	latencySamples: 0,
});

const roundUsd = (value: number) => Math.round(value * 1_000_000) / 1_000_000;

export const normalizeModelKey = (model: string | undefined): string => {
	if (!model) return UNKNOWN_MODEL;
	const key = model.trim().toLowerCase();
	if (key.length === 0) return UNKNOWN_MODEL;
	return key;
};

export const findModelPricing = (
	model: string | undefined,
): ModelPricing | undefined => {
	const key = normalizeModelKey(model);
	if (key === UNKNOWN_MODEL) return undefined;
	if (MODEL_PRICING[key]) return MODEL_PRICING[key];
	const withoutPrefix = key.includes("/")
		? key.slice(key.lastIndexOf("/") + 1)
		: key;
	if (MODEL_PRICING[withoutPrefix]) return MODEL_PRICING[withoutPrefix];
	for (const [name, pricing] of Object.entries(MODEL_PRICING)) {
		if (key.startsWith(name) || name.startsWith(key)) return pricing;
	}
	return undefined;
};

export const estimateCostUsd = (
	usage: AnswerUsage,
	model: string | undefined,
): { costUsd: number; costPriced: boolean } => {
	const pricing = findModelPricing(model);
	if (!pricing) return { costUsd: 0, costPriced: false };
	const cached = Math.min(usage.cachedInputTokens, usage.promptTokens);
	const billableInput = Math.max(0, usage.promptTokens - cached);
	const cachedRate =
		pricing.cachedInputPerMillionUsd ?? pricing.inputPerMillionUsd;
	const inputCost = (billableInput / 1_000_000) * pricing.inputPerMillionUsd;
	const cachedCost = (cached / 1_000_000) * cachedRate;
	const outputCost =
		(usage.completionTokens / 1_000_000) * pricing.outputPerMillionUsd;
	return {
		costUsd: roundUsd(inputCost + cachedCost + outputCost),
		costPriced: true,
	};
};

export const addAnswerMetricTotals = (
	target: AnswerMetricTotals,
	metric: AnswerMetric,
): AnswerMetricTotals => {
	target.answers += 1;
	target.promptTokens += metric.usage.promptTokens;
	target.completionTokens += metric.usage.completionTokens;
	target.totalTokens += metric.usage.totalTokens;
	target.reasoningTokens += metric.usage.reasoningTokens;
	target.cachedInputTokens += metric.usage.cachedInputTokens;
	target.costUsd = roundUsd(target.costUsd + metric.costUsd);
	if (metric.costPriced) target.costPricedAnswers += 1;
	if (metric.latencyMs > 0) {
		target.latencyMsTotal += metric.latencyMs;
		target.latencySamples += 1;
	}
	return target;
};

export const averageLatencyMs = (totals: AnswerMetricTotals): number =>
	totals.latencySamples > 0
		? Math.round(totals.latencyMsTotal / totals.latencySamples)
		: 0;

export const averageTokensPerAnswer = (totals: AnswerMetricTotals): number =>
	totals.answers > 0 ? Math.round(totals.totalTokens / totals.answers) : 0;

export const averageCostPerAnswerUsd = (totals: AnswerMetricTotals): number =>
	totals.answers > 0 ? roundUsd(totals.costUsd / totals.answers) : 0;

export const costPerResolutionUsd = (
	totals: AnswerMetricTotals,
	resolutions: number,
): number => (resolutions > 0 ? roundUsd(totals.costUsd / resolutions) : 0);

export type UsageLike = {
	promptTokens?: number;
	completionTokens?: number;
	totalTokens?: number;
	reasoningTokens?: number;
	cachedInputTokens?: number;
};

export const normalizeUsage = (usage: UsageLike | undefined): AnswerUsage => {
	if (!usage) return emptyAnswerUsage();
	const promptTokens = Math.max(0, usage.promptTokens ?? 0);
	const completionTokens = Math.max(0, usage.completionTokens ?? 0);
	const totalTokens = Math.max(
		0,
		usage.totalTokens ?? promptTokens + completionTokens,
	);
	return {
		promptTokens,
		completionTokens,
		totalTokens,
		reasoningTokens: Math.max(0, usage.reasoningTokens ?? 0),
		cachedInputTokens: Math.max(0, usage.cachedInputTokens ?? 0),
	};
};

export const mergeAnswerUsage = (
	a: AnswerUsage,
	b: AnswerUsage,
): AnswerUsage => ({
	promptTokens: a.promptTokens + b.promptTokens,
	completionTokens: a.completionTokens + b.completionTokens,
	totalTokens: a.totalTokens + b.totalTokens,
	reasoningTokens: a.reasoningTokens + b.reasoningTokens,
	cachedInputTokens: a.cachedInputTokens + b.cachedInputTokens,
});

export { startOfUtcDay } from "./analytics";

export const MODEL_PROVIDER_UNKNOWN = UNKNOWN_MODEL;
