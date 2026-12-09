"use client";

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
	<section className="rounded-lg border border-hairline bg-surface-1">
		<div className="flex items-center justify-between gap-4 border-b border-hairline px-4 py-3">
			<h2 className="text-sm font-medium text-foreground">FAQ gaps</h2>
			{digest ? (
				<span className="text-xs tabular-nums text-ink-subtle">
					{formatPeriod(digest.periodStart, digest.periodEnd)}
				</span>
			) : null}
		</div>
		<div className="px-4">
			{digest === undefined ? (
				<div className="flex flex-col gap-2 py-4">
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className="h-10 animate-pulse rounded-md bg-surface-2"
						/>
					))}
				</div>
			) : digest === null || digest.items.length === 0 ? (
				<p className="py-8 text-center text-sm text-ink-subtle">
					No unanswered questions last week.
				</p>
			) : (
				<div className="divide-y divide-hairline">
					{digest.items.slice(0, 5).map((item) => (
						<div
							key={item.question}
							className="flex items-center justify-between gap-4 py-3"
						>
							<p className="min-w-0 flex-1 text-sm leading-snug text-foreground">
								{item.question}
							</p>
							<span className="shrink-0 rounded-md border border-hairline bg-surface-2 px-2 py-1 text-xs font-medium tabular-nums text-ink-muted">
								{item.count}×
							</span>
						</div>
					))}
				</div>
			)}
		</div>
	</section>
);
