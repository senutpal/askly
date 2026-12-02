import type { MessageDoc } from "@convex-dev/agent";
import { v } from "convex/values";
import { ANALYTICS_DAY_MS } from "../lib/analytics";
import { analyticsRangeDaysValidator } from "../lib/analyticsValidators";
import {
	ANSWER_METRICS_PAGE_SIZE,
	type AnswerMetric,
	type AnswerUsage,
	addAnswerMetricTotals,
	averageCostPerAnswerUsd,
	averageLatencyMs,
	averageTokensPerAnswer,
	emptyAnswerMetricTotals,
	emptyAnswerUsage,
	estimateCostUsd,
	mergeAnswerUsage,
	normalizeModelKey,
	normalizeUsage,
	startOfUtcDay,
} from "../lib/answerMetrics";
import { authedQuery } from "../lib/functions";
import { supportAgent } from "../system/ai/agents/supportAgent";

const MAX_CONVERSATIONS = 256;
const MAX_ANSWERS_RETURNED = 200;

const answerUsageValidator = v.object({
	promptTokens: v.number(),
	completionTokens: v.number(),
	totalTokens: v.number(),
	reasoningTokens: v.number(),
	cachedInputTokens: v.number(),
});

const answerMetricValidator = v.object({
	messageId: v.string(),
	threadId: v.string(),
	conversationId: v.string(),
	organizationId: v.string(),
	day: v.number(),
	createdAt: v.number(),
	model: v.string(),
	provider: v.string(),
	usage: answerUsageValidator,
	latencyMs: v.number(),
	costUsd: v.number(),
	costPriced: v.boolean(),
});

const answerMetricTotalsValidator = v.object({
	answers: v.number(),
	promptTokens: v.number(),
	completionTokens: v.number(),
	totalTokens: v.number(),
	reasoningTokens: v.number(),
	cachedInputTokens: v.number(),
	costUsd: v.number(),
	costPricedAnswers: v.number(),
	latencyMsTotal: v.number(),
	latencySamples: v.number(),
	averageLatencyMs: v.number(),
	averageTokensPerAnswer: v.number(),
	averageCostPerAnswerUsd: v.number(),
});

const answerMetricsOverviewValidator = v.object({
	range: v.object({ days: v.number(), start: v.number(), end: v.number() }),
	totals: answerMetricTotalsValidator,
	answers: v.array(answerMetricValidator),
	generatedAt: v.number(),
});

const messageRole = (message: MessageDoc): string =>
	message.message?.role ?? "unknown";

const messageText = (message: MessageDoc): string =>
	(message.text ?? "").trim();

const collectThreadAnswers = (
	messages: MessageDoc[],
	ctxOrgId: string,
	threadId: string,
	conversationId: string,
): AnswerMetric[] => {
	const ordered = [...messages].sort((a, b) => a.order - b.order);
	const answers: AnswerMetric[] = [];

	let lastUserCreatedAt: number | undefined;
	let group: MessageDoc[] = [];

	const flush = () => {
		if (group.length === 0) return;
		const usage: AnswerUsage = group.reduce<AnswerUsage>(
			(acc, message) => mergeAnswerUsage(acc, normalizeUsage(message.usage)),
			emptyAnswerUsage(),
		);
		const last = group[group.length - 1];
		if (!last) {
			group = [];
			return;
		}
		const lastAssistant =
			[...group].reverse().find((m) => messageText(m).length > 0) ?? last;
		const model = normalizeModelKey(last.model ?? lastAssistant.model);
		const provider = normalizeModelKey(last.provider ?? lastAssistant.provider);
		const promptCreatedAt = lastUserCreatedAt ?? last._creationTime;
		const createdAt = last._creationTime;
		const latencyMs = Math.max(0, createdAt - promptCreatedAt);
		const hasText = group.some((m) => messageText(m).length > 0);
		if (!hasText) {
			group = [];
			return;
		}
		const { costUsd, costPriced } = estimateCostUsd(usage, model);
		answers.push({
			messageId: lastAssistant._id,
			threadId,
			conversationId,
			organizationId: ctxOrgId,
			day: startOfUtcDay(createdAt),
			createdAt,
			model,
			provider,
			usage,
			latencyMs,
			costUsd,
			costPriced,
		});
		group = [];
	};

	for (const message of ordered) {
		const role = messageRole(message);
		if (role === "user") {
			flush();
			lastUserCreatedAt = message._creationTime;
			continue;
		}
		if (role === "assistant" && message.status !== "failed") {
			group.push(message);
		}
	}

	flush();
	return answers;
};

export const getAnswerMetrics = authedQuery({
	args: { days: analyticsRangeDaysValidator },
	returns: answerMetricsOverviewValidator,
	handler: async (ctx, args) => {
		const now = Date.now();
		const today = startOfUtcDay(now);
		const start = today - (args.days - 1) * ANALYTICS_DAY_MS;

		const conversations = await ctx.db
			.query("conversations")
			.withIndex("by_organization_id", (q) => q.eq("organizationId", ctx.orgId))
			.take(MAX_CONVERSATIONS);

		const perConversation = await Promise.all(
			conversations.map(async (conversation) => {
				const page = await supportAgent.listMessages(ctx, {
					threadId: conversation.threadId,
					paginationOpts: { numItems: ANSWER_METRICS_PAGE_SIZE, cursor: null },
					statuses: ["success", "pending"],
				});
				return collectThreadAnswers(
					page.page,
					ctx.orgId,
					conversation.threadId,
					conversation._id,
				);
			}),
		);

		const inRange = perConversation
			.flat()
			.filter((answer) => answer.createdAt >= start && answer.createdAt <= now)
			.sort((a, b) => b.createdAt - a.createdAt);

		const totals = inRange.reduce(
			(acc, answer) => addAnswerMetricTotals(acc, answer),
			emptyAnswerMetricTotals(),
		);

		return {
			range: { days: args.days, start, end: now },
			totals: {
				...totals,
				averageLatencyMs: averageLatencyMs(totals),
				averageTokensPerAnswer: averageTokensPerAnswer(totals),
				averageCostPerAnswerUsd: averageCostPerAnswerUsd(totals),
			},
			answers: inRange.slice(0, MAX_ANSWERS_RETURNED),
			generatedAt: now,
		};
	},
});
