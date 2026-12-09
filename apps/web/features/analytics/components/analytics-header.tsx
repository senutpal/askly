"use client";

import { Button, SidebarTrigger } from "@workspace/ui";
import { Download } from "lucide-react";

import { ANALYTICS_RANGES } from "../constants";
import type { AnalyticsRangeDays } from "../types";

export const AnalyticsHeader = ({
	days,
	onDaysChange,
	onExport,
	canExport,
}: {
	days: AnalyticsRangeDays;
	onDaysChange: (days: AnalyticsRangeDays) => void;
	onExport: () => void;
	canExport: boolean;
}) => (
	<header className="mb-8 flex flex-col gap-4 border-b border-hairline pb-6 lg:flex-row lg:items-end lg:justify-between">
		<div className="flex items-start gap-3">
			<SidebarTrigger className="mt-0.5 size-8 shrink-0 rounded-md border border-hairline bg-surface-1 text-ink-muted hover:bg-surface-2 hover:text-foreground" />
			<div className="min-w-0">
				<h1 className="text-2xl font-semibold tracking-tight text-foreground">
					Analytics
				</h1>
				<p className="mt-1 max-w-xl text-sm text-ink-subtle">
					Exact counts, daily trends, top intents, and the documents cited most
					often.
				</p>
			</div>
		</div>

		<div className="flex flex-wrap items-center gap-2">
			<div className="flex items-center gap-0.5 rounded-md border border-hairline bg-surface-1 p-0.5">
				{ANALYTICS_RANGES.map((option) => (
					<Button
						key={option.days}
						variant={days === option.days ? "default" : "ghost"}
						size="sm"
						className="h-7 rounded-sm px-2.5 text-xs font-medium tabular-nums"
						onClick={() => onDaysChange(option.days)}
					>
						{option.label}
					</Button>
				))}
			</div>
			<Button
				variant="outline"
				size="sm"
				onClick={onExport}
				disabled={!canExport}
			>
				<Download className="size-3.5" strokeWidth={1.5} />
				Export CSV
			</Button>
		</div>
	</header>
);
