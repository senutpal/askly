"use client";

import {
	formatCount,
	formatLatencyMs,
	formatUsd,
	formatUsdPrecise,
} from "../lib/format";
import type { AnswerMetric, AnswerMetricTotals } from "../types";

const UnitStat = ({
	label,
	value,
	hint,
}: {
	label: string;
	value: string;
	hint: string;
}) => (
	<div className="rounded-md border border-hairline bg-surface-2 p-4">
		<p className="text-xs font-medium text-ink-subtle">{label}</p>
		<p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
			{value}
		</p>
		<p className="mt-1 text-xs tabular-nums text-ink-subtle">{hint}</p>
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
		<section className="rounded-lg border border-hairline bg-surface-1 p-5 sm:p-6">
			<div>
				<h2 className="text-sm font-medium text-foreground">Unit economics</h2>
				<p className="mt-0.5 text-xs text-ink-subtle">
					Tokens, cost, and latency per AI answer in this range.
				</p>
			</div>

			{hasAnswers ? (
				<>
					<div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
						<UnitStat
							label="AI answers"
							value={formatCount(totals.answers)}
							hint={`${formatCount(totals.totalTokens)} total tokens`}
						/>
						<UnitStat
							label="Avg tokens / answer"
							value={formatCount(totals.averageTokensPerAnswer)}
							hint={`${formatCount(totals.promptTokens)} in · ${formatCount(totals.completionTokens)} out`}
						/>
						<UnitStat
							label="Avg latency"
							value={formatLatencyMs(totals.averageLatencyMs)}
							hint="Prompt saved to answer saved"
						/>
						<UnitStat
							label="Cost / answer"
							value={formatUsd(totals.averageCostPerAnswerUsd)}
							hint={`${formatUsd(totals.costUsd)} total · ${totals.costPricedAnswers}/${totals.answers} priced`}
						/>
					</div>

					<PerAnswerTable answers={answers} totals={totals} />
				</>
			) : (
				<div className="mt-4 flex h-32 items-center justify-center">
					<p className="text-sm text-ink-subtle">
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
			<span className="font-medium tabular-nums text-error">
				{broken} broken
			</span>
		);
	}
	if (health && health.ok > 0 && health.unknown === 0 && health.broken === 0) {
		return <span className="text-ink-subtle">OK</span>;
	}
	if (health && health.noLink > 0 && health.ok === 0 && health.unknown === 0) {
		return <span className="text-ink-subtle">No source link</span>;
	}
	return <span className="text-ink-subtle">Unchecked</span>;
};

const PerAnswerTable = ({
	answers,
	totals,
}: {
	answers: AnswerMetric[];
	totals: AnswerMetricTotals;
}) => (
	<div className="mt-4">
		<p className="mb-2 text-xs tabular-nums text-ink-subtle">
			Per answer:{" "}
			{formatCount(
				Math.round(
					perAnswer(totals, (t) => t.promptTokens + t.completionTokens),
				),
			)}{" "}
			tokens average · {formatUsdPrecise(totals.costUsd)} total
		</p>
		<div className="overflow-x-auto rounded-md border border-hairline">
			<table className="w-full min-w-[900px] text-left text-sm">
				<thead>
					<tr className="border-b border-hairline bg-surface-2 text-xs text-ink-subtle">
						<th scope="col" className="whitespace-nowrap px-3 py-2 font-medium">
							Model
						</th>
						<th
							scope="col"
							className="whitespace-nowrap px-3 py-2 text-right font-medium"
						>
							In
						</th>
						<th
							scope="col"
							className="whitespace-nowrap px-3 py-2 text-right font-medium"
						>
							Out
						</th>
						<th
							scope="col"
							className="whitespace-nowrap px-3 py-2 text-right font-medium"
						>
							Total
						</th>
						<th
							scope="col"
							className="whitespace-nowrap px-3 py-2 text-right font-medium"
						>
							Latency
						</th>
						<th
							scope="col"
							className="whitespace-nowrap px-3 py-2 text-right font-medium"
						>
							Cost
						</th>
						<th scope="col" className="whitespace-nowrap px-3 py-2 font-medium">
							Fingerprint
						</th>
						<th scope="col" className="whitespace-nowrap px-3 py-2 font-medium">
							Consistency
						</th>
						<th scope="col" className="whitespace-nowrap px-3 py-2 font-medium">
							Source links
						</th>
						<th scope="col" className="whitespace-nowrap px-3 py-2 font-medium">
							Last verified
						</th>
					</tr>
				</thead>
				<tbody>
					{answers.slice(0, 12).map((answer) => (
						<tr
							key={answer.messageId}
							className="border-b border-hairline transition-colors last:border-0 hover:bg-surface-2/60"
						>
							<td className="whitespace-nowrap px-3 py-2.5">
								<span className="block max-w-[220px] truncate font-medium text-foreground">
									{answer.model}
								</span>
								<span className="text-xs text-ink-subtle">
									{answer.provider}
								</span>
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground">
								{formatCount(answer.usage.promptTokens)}
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground">
								{formatCount(answer.usage.completionTokens)}
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground">
								{formatCount(answer.usage.totalTokens)}
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground">
								{formatLatencyMs(answer.latencyMs)}
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-foreground">
								{answer.costPriced ? formatUsd(answer.costUsd) : "—"}
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-ink-subtle">
								{answer.answerFingerprint
									? answer.answerFingerprint.slice(0, 12)
									: "—"}
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 text-xs">
								{answer.consistencyChecked ? (
									answer.conflictDetected ? (
										<span className="font-medium tabular-nums text-error">
											Conflict ({answer.conflictCount ?? 0})
										</span>
									) : (
										<span className="text-ink-subtle">No conflicts</span>
									)
								) : (
									<span className="text-ink-subtle">Not checked</span>
								)}
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 text-xs">
								{sourceLinkLabel(answer)}
							</td>
							<td className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums text-ink-subtle">
								{answer.lastVerified
									? new Date(answer.lastVerified).toLocaleString()
									: "—"}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	</div>
);
