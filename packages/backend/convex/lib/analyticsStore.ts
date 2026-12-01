import type { MutationCtx } from "../_generated/server";
import {
	type AnalyticsMetricKey,
	type AnalyticsTotals,
	analyticsCounterKey,
	analyticsCounterLabel,
	classifyIntent,
	startOfUtcDay,
} from "./analytics";
import { uniqueDoc } from "./uniqueDoc";

const applyChanges = (
	existing: AnalyticsTotals,
	changes: Partial<AnalyticsTotals>,
): AnalyticsTotals => {
	const next: AnalyticsTotals = {
		conversations: existing.conversations,
		messages: existing.messages,
		answers: existing.answers,
		escalations: existing.escalations,
		resolutions: existing.resolutions,
	};
	for (const metric of Object.keys(changes) as AnalyticsMetricKey[]) {
		next[metric] = next[metric] + (changes[metric] ?? 0);
	}
	return next;
};

export const bumpAnalyticsDaily = async (
	ctx: MutationCtx,
	organizationId: string,
	changes: Partial<AnalyticsTotals>,
	at: number,
) => {
	if (Object.keys(changes).length === 0) return;

	const day = startOfUtcDay(at);
	const existing = await uniqueDoc(
		ctx.db
			.query("analyticsDaily")
			.withIndex("by_organization_id_and_day", (q) =>
				q.eq("organizationId", organizationId).eq("day", day),
			),
	);

	if (existing) {
		await ctx.db.patch(existing._id, {
			...applyChanges(existing, changes),
			updatedAt: at,
		});
		return;
	}

	await ctx.db.insert("analyticsDaily", {
		organizationId,
		day,
		...applyChanges(
			{
				conversations: 0,
				messages: 0,
				answers: 0,
				escalations: 0,
				resolutions: 0,
			},
			changes,
		),
		updatedAt: at,
	});
};

const bumpCounter = async (
	ctx: MutationCtx,
	args: {
		organizationId: string;
		kind: "intent" | "document";
		key: string;
		label: string;
		at: number;
		amount?: number;
	},
) => {
	const day = startOfUtcDay(args.at);
	const key = analyticsCounterKey(args.key);
	const label = analyticsCounterLabel(args.label);
	const amount = args.amount ?? 1;
	const existing = await uniqueDoc(
		ctx.db
			.query("analyticsCounters")
			.withIndex("by_organization_id_and_kind_and_day_and_key", (q) =>
				q
					.eq("organizationId", args.organizationId)
					.eq("kind", args.kind)
					.eq("day", day)
					.eq("key", key),
			),
	);

	if (existing) {
		await ctx.db.patch(existing._id, {
			count: existing.count + amount,
			label,
			updatedAt: args.at,
		});
		return;
	}

	await ctx.db.insert("analyticsCounters", {
		organizationId: args.organizationId,
		kind: args.kind,
		day,
		key,
		label,
		count: amount,
		updatedAt: args.at,
	});
};

export const recordAnalyticsConversation = async (
	ctx: MutationCtx,
	organizationId: string,
	at: number,
) => {
	await bumpAnalyticsDaily(ctx, organizationId, { conversations: 1 }, at);
};

export const recordAnalyticsStatusChange = async (
	ctx: MutationCtx,
	args: {
		organizationId: string;
		from: "unresolved" | "escalated" | "resolved" | undefined;
		to: "unresolved" | "escalated" | "resolved" | undefined;
		at: number;
	},
) => {
	if (!args.from || !args.to || args.from === args.to) return;

	const changes: Partial<AnalyticsTotals> = {};
	if (args.to === "escalated") changes.escalations = 1;
	if (args.to === "resolved") changes.resolutions = 1;

	await bumpAnalyticsDaily(ctx, args.organizationId, changes, args.at);
};

export const recordAnalyticsTurn = async (
	ctx: MutationCtx,
	args: {
		organizationId: string;
		prompt: string;
		answered: boolean;
		documents: string[];
		at: number;
	},
) => {
	const intent = classifyIntent(args.prompt);

	await bumpAnalyticsDaily(
		ctx,
		args.organizationId,
		{ messages: 1, answers: args.answered ? 1 : 0 },
		args.at,
	);
	await bumpCounter(ctx, {
		organizationId: args.organizationId,
		kind: "intent",
		key: intent.key,
		label: intent.label,
		at: args.at,
	});

	if (!args.answered) return;

	for (const document of new Set(args.documents)) {
		await bumpCounter(ctx, {
			organizationId: args.organizationId,
			kind: "document",
			key: document,
			label: document,
			at: args.at,
		});
	}
};
