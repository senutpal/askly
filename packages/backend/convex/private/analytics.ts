import type { QueryCtx } from "../_generated/server";
import {
	ANALYTICS_DAY_MS,
	ANALYTICS_PAGE_SIZE,
	ANALYTICS_TOP_ITEMS,
	type AnalyticsTotals,
	emptyAnalyticsTotals,
	startOfUtcDay,
} from "../lib/analytics";
import {
	analyticsOverviewValidator,
	analyticsRangeDaysValidator,
} from "../lib/analyticsValidators";
import { authedQuery } from "../lib/functions";

const pickTotals = (row: AnalyticsTotals): AnalyticsTotals => ({
	conversations: row.conversations,
	messages: row.messages,
	answers: row.answers,
	escalations: row.escalations,
	resolutions: row.resolutions,
});

const addTotals = (target: AnalyticsTotals, source: AnalyticsTotals) => {
	for (const metric of Object.keys(target) as (keyof AnalyticsTotals)[]) {
		target[metric] += source[metric];
	}
};

const listDailyRows = async (
	ctx: QueryCtx,
	organizationId: string,
	start: number,
	end: number,
) => {
	const rows: (AnalyticsTotals & { day: number })[] = [];
	let cursor: string | null = null;

	do {
		const page = await ctx.db
			.query("analyticsDaily")
			.withIndex("by_organization_id_and_day", (q) =>
				q
					.eq("organizationId", organizationId)
					.gte("day", start)
					.lte("day", end),
			)
			.paginate({ cursor, numItems: ANALYTICS_PAGE_SIZE });

		for (const row of page.page) {
			rows.push({ day: row.day, ...pickTotals(row) });
		}
		cursor = page.isDone ? null : page.continueCursor;
	} while (cursor);

	return rows;
};

const listTopCounters = async (
	ctx: QueryCtx,
	organizationId: string,
	kind: "intent" | "document",
	start: number,
	end: number,
) => {
	const totals = new Map<string, { label: string; count: number }>();
	let cursor: string | null = null;

	do {
		const page = await ctx.db
			.query("analyticsCounters")
			.withIndex("by_organization_id_and_kind_and_day_and_key", (q) =>
				q
					.eq("organizationId", organizationId)
					.eq("kind", kind)
					.gte("day", start)
					.lte("day", end),
			)
			.paginate({ cursor, numItems: ANALYTICS_PAGE_SIZE });

		for (const row of page.page) {
			const current = totals.get(row.key);
			totals.set(row.key, {
				label: row.label,
				count: (current?.count ?? 0) + row.count,
			});
		}
		cursor = page.isDone ? null : page.continueCursor;
	} while (cursor);

	return Array.from(totals.entries())
		.map(([key, value]) => ({ key, label: value.label, count: value.count }))
		.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
		.slice(0, ANALYTICS_TOP_ITEMS);
};

export const getOverview = authedQuery({
	args: { days: analyticsRangeDaysValidator },
	returns: analyticsOverviewValidator,
	handler: async (ctx, args) => {
		const now = Date.now();
		const today = startOfUtcDay(now);
		const currentStart = today - (args.days - 1) * ANALYTICS_DAY_MS;
		const previousStart = currentStart - args.days * ANALYTICS_DAY_MS;

		const rows = await listDailyRows(ctx, ctx.orgId, previousStart, today);
		const currentRows = new Map(
			rows
				.filter((row) => row.day >= currentStart)
				.map((row) => [row.day, row]),
		);
		const previousTotals = emptyAnalyticsTotals();
		const totals = emptyAnalyticsTotals();

		for (const row of rows) {
			if (row.day < currentStart) {
				addTotals(previousTotals, row);
			}
		}

		const series = Array.from({ length: args.days }, (_, index) => {
			const day = currentStart + index * ANALYTICS_DAY_MS;
			const row = currentRows.get(day);
			if (row) addTotals(totals, row);
			return {
				day,
				...(row ? pickTotals(row) : emptyAnalyticsTotals()),
			};
		});

		const [topIntents, topDocuments] = await Promise.all([
			listTopCounters(ctx, ctx.orgId, "intent", currentStart, today),
			listTopCounters(ctx, ctx.orgId, "document", currentStart, today),
		]);

		return {
			range: { days: args.days, start: currentStart, end: now },
			totals,
			previousTotals,
			series,
			topIntents,
			topDocuments,
			generatedAt: now,
		};
	},
});
