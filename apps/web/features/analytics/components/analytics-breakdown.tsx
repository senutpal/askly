"use client";

import type { ReactNode } from "react";

import { formatCount } from "../lib/format";
import type { AnalyticsCounter } from "../types";

export const AnalyticsBreakdown = ({
	title,
	description,
	items,
	emptyLabel,
	icon,
}: {
	title: string;
	description: string;
	items: AnalyticsCounter[];
	emptyLabel: string;
	icon: ReactNode;
}) => {
	const max = items[0]?.count ?? 0;

	return (
		<section className="rounded-3xl border border-border/40 bg-card/50 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
			<div className="flex items-start justify-between gap-4">
				<div>
					<h2 className="font-semibold tracking-tight">{title}</h2>
					<p className="text-xs text-muted-foreground">{description}</p>
				</div>
				<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
					{icon}
				</div>
			</div>

			{items.length === 0 ? (
				<div className="flex h-40 items-center justify-center">
					<p className="text-sm text-muted-foreground">{emptyLabel}</p>
				</div>
			) : (
				<div className="mt-5 flex flex-col gap-4">
					{items.slice(0, 5).map((item) => (
						<div key={item.key}>
							<div className="flex items-baseline justify-between gap-4">
								<p className="min-w-0 truncate text-sm font-medium">
									{item.label}
								</p>
								<span className="shrink-0 text-sm font-semibold">
									{formatCount(item.count)}
								</span>
							</div>
							<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
								<div
									className="h-full rounded-full bg-primary/70"
									style={{
										width: `${max > 0 ? Math.max(4, (item.count / max) * 100) : 0}%`,
									}}
								/>
							</div>
						</div>
					))}
				</div>
			)}
		</section>
	);
};
