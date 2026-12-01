"use client";

import { Star, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ReactNode } from "react";
import type { CsatOverview } from "../types";

const FeedbackStat = ({
	icon,
	label,
	value,
}: {
	icon: ReactNode;
	label: string;
	value: string;
}) => (
	<div className="flex items-center gap-3 rounded-xl bg-muted/40 px-3 py-2">
		<span className="text-muted-foreground">{icon}</span>
		<div>
			<p className="text-xs text-muted-foreground">{label}</p>
			<p className="text-lg font-semibold tabular-nums">{value}</p>
		</div>
	</div>
);

export const AnalyticsCsat = ({ csat }: { csat: CsatOverview | null }) => {
	if (!csat) return null;

	const hasRatings = csat.answerUp + csat.answerDown + csat.handoffCount > 0;

	return (
		<section className="rounded-2xl border border-border/40 bg-card/50 p-5">
			<div className="flex items-center justify-between">
				<h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
					Feedback
				</h2>
				<span className="text-xs text-muted-foreground">
					Visitor ratings in this range
				</span>
			</div>
			{hasRatings ? (
				<div className="mt-3 grid gap-3 sm:grid-cols-3">
					<FeedbackStat
						icon={<ThumbsUp className="h-4 w-4" />}
						label="Helpful answers"
						value={String(csat.answerUp)}
					/>
					<FeedbackStat
						icon={<ThumbsDown className="h-4 w-4" />}
						label="Unhelpful answers"
						value={String(csat.answerDown)}
					/>
					<FeedbackStat
						icon={<Star className="h-4 w-4" />}
						label={`Handoff ratings (${csat.handoffCount})`}
						value={
							csat.handoffCount === 0 ? "—" : csat.handoffAverage.toFixed(1)
						}
					/>
				</div>
			) : (
				<p className="mt-3 text-sm text-muted-foreground">
					No ratings recorded in this range.
				</p>
			)}
		</section>
	);
};
