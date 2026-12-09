"use client";

import type { CsatOverview } from "../types";

const FeedbackRow = ({
	label,
	context,
	value,
}: {
	label: string;
	context: string;
	value: string;
}) => (
	<div className="flex items-baseline justify-between gap-4 px-4 py-3">
		<div className="min-w-0">
			<p className="text-sm text-foreground">{label}</p>
			<p className="mt-0.5 text-xs tabular-nums text-ink-subtle">{context}</p>
		</div>
		<p className="shrink-0 text-lg font-semibold tabular-nums text-foreground">
			{value}
		</p>
	</div>
);

export const AnalyticsCsat = ({ csat }: { csat: CsatOverview | null }) => {
	if (!csat) return null;

	const hasRatings = csat.answerUp + csat.answerDown + csat.handoffCount > 0;

	return (
		<section className="flex h-full flex-col rounded-lg border border-hairline bg-surface-1">
			<div className="border-b border-hairline px-4 py-3">
				<h2 className="text-sm font-medium text-foreground">Feedback</h2>
				<p className="mt-0.5 text-xs text-ink-subtle">
					Visitor ratings in this range.
				</p>
			</div>
			{hasRatings ? (
				<div className="flex-1 divide-y divide-hairline">
					<FeedbackRow
						label="Helpful answers"
						context="Marked helpful by visitors"
						value={String(csat.answerUp)}
					/>
					<FeedbackRow
						label="Unhelpful answers"
						context="Marked unhelpful by visitors"
						value={String(csat.answerDown)}
					/>
					<FeedbackRow
						label="Handoff rating"
						context={`${csat.handoffCount} ratings`}
						value={
							csat.handoffCount === 0 ? "—" : csat.handoffAverage.toFixed(1)
						}
					/>
				</div>
			) : (
				<p className="flex flex-1 items-center px-4 py-8 text-sm text-ink-subtle">
					No ratings recorded in this range.
				</p>
			)}
		</section>
	);
};
