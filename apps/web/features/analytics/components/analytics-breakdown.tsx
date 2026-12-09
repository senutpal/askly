"use client";

import { formatCount } from "../lib/format";
import type { AnalyticsCounter } from "../types";

const BAR_STEPS = [
	"bg-primary",
	"bg-ink-tertiary/60",
	"bg-ink-tertiary/50",
	"bg-ink-tertiary/40",
	"bg-ink-tertiary/30",
];

export const AnalyticsBreakdown = ({
	title,
	description,
	items,
	emptyLabel,
}: {
	title: string;
	description: string;
	items: AnalyticsCounter[];
	emptyLabel: string;
}) => {
	const max = items[0]?.count ?? 0;

	return (
		<section className="flex h-full flex-col rounded-lg border border-hairline bg-surface-1">
			<div className="border-b border-hairline px-4 py-3">
				<h2 className="text-sm font-medium text-foreground">{title}</h2>
				<p className="mt-0.5 text-xs text-ink-subtle">{description}</p>
			</div>

			{items.length === 0 ? (
				<div className="flex flex-1 items-center justify-center px-4 py-10">
					<p className="text-sm text-ink-subtle">{emptyLabel}</p>
				</div>
			) : (
				<ol className="divide-y divide-hairline">
					{items.slice(0, 5).map((item, index) => (
						<li
							key={item.key}
							className="px-4 py-3 transition-colors hover:bg-surface-2"
						>
							<div className="flex items-baseline justify-between gap-4">
								<div className="flex min-w-0 items-baseline gap-2">
									<span className="w-3 shrink-0 text-xs tabular-nums text-ink-tertiary">
										{index + 1}
									</span>
									<p className="min-w-0 truncate text-sm text-foreground">
										{item.label}
									</p>
								</div>
								<span className="shrink-0 text-sm font-medium tabular-nums text-foreground">
									{formatCount(item.count)}
								</span>
							</div>
							<div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3">
								<div
									className={`h-full rounded-full ${BAR_STEPS[index] ?? "bg-ink-tertiary/30"}`}
									style={{
										width: `${max > 0 ? Math.max(3, (item.count / max) * 100) : 0}%`,
									}}
								/>
							</div>
						</li>
					))}
				</ol>
			)}
		</section>
	);
};
