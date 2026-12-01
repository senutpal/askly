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
	<header className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
		<div className="flex items-start gap-4">
			<SidebarTrigger className="mt-1 h-10 w-10 rounded-xl border border-border/40 bg-background/50 transition-all hover:bg-accent hover:text-accent-foreground" />
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
					Analytics
				</h1>
				<p className="max-w-xl text-sm font-medium text-muted-foreground/80">
					Exact counts, daily trends, top intents, and the documents doing the
					most work.
				</p>
			</div>
		</div>

		<div className="flex flex-wrap items-center gap-3">
			<div className="flex items-center gap-1 rounded-xl border border-border/40 bg-background/50 p-1">
				{ANALYTICS_RANGES.map((option) => (
					<Button
						key={option.days}
						variant={days === option.days ? "default" : "ghost"}
						size="sm"
						className="h-8 rounded-lg px-3 text-xs font-semibold"
						onClick={() => onDaysChange(option.days)}
					>
						{option.label}
					</Button>
				))}
			</div>
			<Button
				variant="outline"
				className="h-10 rounded-xl border-border/40 bg-background/50"
				onClick={onExport}
				disabled={!canExport}
			>
				<Download className="h-4 w-4" />
				Export CSV
			</Button>
		</div>
	</header>
);
