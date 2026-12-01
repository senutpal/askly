"use client";

import { HelpCircle } from "lucide-react";

type FaqGapDigest = {
	periodStart: number;
	periodEnd: number;
	generatedAt: number;
	items: { question: string; count: number; lastSeenAt: number }[];
};

const periodFormatter = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});

const formatPeriod = (start: number, end: number) =>
	`${periodFormatter.format(new Date(start))} – ${periodFormatter.format(new Date(end - 1))}`;

export const OverviewFaqGaps = ({
	digest,
}: {
	digest: FaqGapDigest | null | undefined;
}) => (
	<div className="group relative overflow-hidden rounded-3xl border border-border/40 bg-card/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
		<div className="flex items-center justify-between border-b border-border/40 p-6">
			<div className="flex items-center gap-2">
				<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
					<HelpCircle className="h-4 w-4" />
				</div>
				<h2 className="font-semibold tracking-tight">FAQ Gaps</h2>
			</div>
			{digest ? (
				<span className="text-xs font-medium text-muted-foreground">
					{formatPeriod(digest.periodStart, digest.periodEnd)}
				</span>
			) : null}
		</div>
		<div className="p-6">
			{digest === undefined ? (
				<div className="flex flex-col gap-2">
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className="h-12 rounded-xl bg-muted/50 animate-pulse"
						/>
					))}
				</div>
			) : digest === null || digest.items.length === 0 ? (
				<div className="text-center py-8">
					<p className="text-sm text-muted-foreground">
						No unanswered questions last week.
					</p>
				</div>
			) : (
				<div className="flex flex-col gap-2">
					{digest.items.slice(0, 5).map((item) => (
						<div
							key={item.question}
							className="flex items-center justify-between gap-4 rounded-xl border border-border/50 bg-background/50 p-3 transition-colors hover:bg-accent/50"
						>
							<p className="min-w-0 flex-1 text-sm font-medium leading-snug">
								{item.question}
							</p>
							<span className="shrink-0 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600">
								{item.count}×
							</span>
						</div>
					))}
				</div>
			)}
		</div>
	</div>
);
