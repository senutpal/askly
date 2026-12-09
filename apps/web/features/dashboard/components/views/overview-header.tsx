"use client";

import { SidebarTrigger } from "@workspace/ui";

import { ModeToggle } from "@/components/mode-toggle";

export const OverviewHeader = () => (
	<header className="mb-8 flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-center sm:justify-between">
		<div className="flex min-w-0 items-center gap-3">
			<SidebarTrigger className="size-8 shrink-0 rounded-md border border-hairline bg-surface-1 text-ink-muted hover:bg-surface-2 hover:text-foreground" />
			<div className="min-w-0">
				<h1 className="truncate text-xl font-semibold tracking-tight text-foreground">
					Overview
				</h1>
				<p className="mt-1 text-sm text-ink-subtle">
					Support activity and workspace status.
				</p>
			</div>
		</div>
		<div className="flex items-center gap-2 sm:justify-end">
			<ModeToggle />
		</div>
	</header>
);
