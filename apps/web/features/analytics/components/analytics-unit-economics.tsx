"use client";

import { Coins, Gauge, Layers } from "lucide-react";
import type { ReactNode } from "react";
import {
	formatCount,
	formatLatencyMs,
	formatUsd,
	formatUsdPrecise,
} from "../lib/format";
import type { AnswerMetric, AnswerMetricTotals } from "../types";

const UnitStat = ({
	icon,
	label,
	value,
	hint,
}: {
	icon: ReactNode;
	label: string;
	value: string;
	hint: string;
}) => (
	<div className="rounded-2xl border border-border/40 bg-card/50 p-5 transition-colors hover:bg-card">
		<div className="flex items-center justify-between text-muted-foreground">
			<span className="text-[11px] font-semibold uppercase tracking-wider">
				{label}
			</span>
			{icon}
		</div>
		<p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
			{value}
		</p>
		<span className="mt-2 block text-xs text-muted-foreground">{hint}</span>
	</div>
);

const perAnswer = (
	totals: AnswerMetricTotals,
	pick: (t: AnswerMetricTotals) => number,
) => (totals.answers > 0 ? pick(totals) / totals.answers : 0);

export const AnalyticsUnitEconomics = ({
	totals,
	answers,
}: {
	totals: AnswerMetricTotals;
	answers: AnswerMetric[];
}) => {
	const hasAnswers = totals.answers > 0;

	return (
		<section className="rounded-3xl border border-border/40 bg-card/50 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
			<div className="flex items-start justify-between gap-4">
				<div>
					<h2 className="font-semibold tracking-tight">Unit economics</h2>
					<p className="text-xs text-muted-foreground">
						Tokens, cost, and latency per AI answer in this range.
					</p>
				</div>
				<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
					<Coins className="h-4 w-4" />
				</div>
			</div>

			{hasAnswers ? (
				<>
					<div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
						<UnitStat
							icon={<Layers className="h-4 w-4" />}
							label="AI answers"
							value={formatCount(totals.answers)}
							hint={`${formatCount(totals.totalTokens)} total tokens`}
						/>
						<UnitStat
							icon={<Gauge className="h-4 w-4" />}
							label="Avg tokens / answer"
							value={formatCount(totals.averageTokensPerAnswer)}
							hint={`${formatCount(totals.promptTokens)} in · ${formatCount(totals.completionTokens)} out`}
						/>
						<UnitStat
							icon={<Gauge className="h-4 w-4" />}
							label="Avg latency"
							value={formatLatencyMs(totals.averageLatencyMs)}
							hint="Prompt saved to answer saved"
						/>
						<UnitStat
							icon={<Coins className="h-4 w-4" />}
							label="Cost / answer"
							value={formatUsd(totals.averageCostPerAnswerUsd)}
							hint={`${formatUsd(totals.costUsd)} total · ${totals.costPricedAnswers}/${totals.answers} priced`}
						/>
					</div>

					<PerAnswerTable answers={answers} totals={totals} />
				</>
			) : (
				<div className="mt-5 flex h-32 items-center justify-center">
					<p className="text-sm text-muted-foreground">
						No AI answers recorded in this range.
					</p>
				</div>
			)}
		</section>
	);
};

const sourceLinkLabel = (answer: AnswerMetric) => {
	const health = answer.sourceLinkHealth;
	const broken = answer.sourceLinkBrokenCount ?? health?.broken ?? 0;
	if (broken > 0) {
		return (
			<span className="font-medium text-destructive">{broken} broken</span>
		);
	}
	if (health && health.ok > 0 && health.unknown === 0 && health.broken === 0) {
		return <span className="text-muted-foreground">OK</span>;
	}
	if (health && health.noLink > 0 && health.ok === 0 && health.unknown === 0) {
		return <span className="text-muted-foreground">No source link</span>;
	}
	if (health && health.unknown > 0) {
		return <span className="text-muted-foreground">Unchecked</span>;
	}
	return <span className="text-muted-foreground">Unchecked</span>;
};

const PerAnswerTable = ({
	answers,
	totals,
}: {
	answers: AnswerMetric[];
	totals: AnswerMetricTotals;
}) => (
	<div className="mt-5 overflow-x-auto">
		<p className="mb-2 text-xs text-muted-foreground">
			Per answer · avg in+out{" "}
			{formatCount(
				Math.round(
					perAnswer(totals, (t) => t.promptTokens + t.completionTokens),
				),
			)}{" "}
			tokens · total {formatUsdPrecise(totals.costUsd)}
		</p>
		<table className="w-full text-left text-sm">
			<thead>
				<tr className="border-b border-border/40 text-[11px] uppercase tracking-wider text-muted-foreground">
					<th className="py-2 pr-4 font-semibold">Model</th>
					<th className="py-2 pr-4 font-semibold text-right">In</th>
					<th className="py-2 pr-4 font-semibold text-right">Out</th>
					<th className="py-2 pr-4 font-semibold text-right">Total</th>
					<th className="py-2 pr-4 font-semibold text-right">Latency</th>
					<th className="py-2 pr-4 font-semibold text-right">Cost</th>
					<th className="py-2 pr-4 font-semibold">Fingerprint</th>
					<th className="py-2 pr-4 font-semibold">Consistency</th>
					<th className="py-2 pr-4 font-semibold">Source links</th>
					<th className="py-2 font-semibold">Last verified</th>
				</tr>
			</thead>
			<tbody>
				{answers.slice(0, 12).map((answer) => (
					<tr
						key={answer.messageId}
						className="border-b border-border/20 last:border-0"
					>
						<td className="py-2 pr-4">
							<span className="block max-w-[220px] truncate font-medium">
								{answer.model}
							</span>
							<span className="text-xs text-muted-foreground">
								{answer.provider}
							</span>
						</td>
						<td className="py-2 pr-4 text-right tabular-nums">
							{formatCount(answer.usage.promptTokens)}
						</td>
						<td className="py-2 pr-4 text-right tabular-nums">
							{formatCount(answer.usage.completionTokens)}
						</td>
						<td className="py-2 pr-4 text-right tabular-nums">
							{formatCount(answer.usage.totalTokens)}
						</td>
						<td className="py-2 pr-4 text-right tabular-nums">
							{formatLatencyMs(answer.latencyMs)}
						</td>
						<td className="py-2 pr-4 text-right tabular-nums">
							{answer.costPriced ? formatUsd(answer.costUsd) : "—"}
						</td>
						<td className="py-2 pr-4 font-mono text-xs">
							{answer.answerFingerprint
								? answer.answerFingerprint.slice(0, 12)
								: "—"}
						</td>
						<td className="py-2 pr-4 text-xs">
							{answer.consistencyChecked ? (
								answer.conflictDetected ? (
									<span className="font-medium text-destructive">
										Conflict ({answer.conflictCount ?? 0})
									</span>
								) : (
									<span className="text-muted-foreground">No conflicts</span>
								)
							) : (
								<span className="text-muted-foreground">Not checked</span>
							)}
						</td>
						<td className="py-2 pr-4 text-xs">{sourceLinkLabel(answer)}</td>
						<td className="py-2 text-xs text-muted-foreground">
							{answer.lastVerified
								? new Date(answer.lastVerified).toLocaleString()
								: "—"}
						</td>
					</tr>
				))}
			</tbody>
		</table>
	</div>
);
