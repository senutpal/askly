"use client";

import { OrganizationSwitcher } from "@clerk/nextjs";
import { SidebarTrigger } from "@workspace/ui";

import { ModeToggle } from "@/components/mode-toggle";

export const OverviewHeader = () => (
	<header className="mb-12 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
		<div className="flex items-center gap-4">
			<SidebarTrigger className="h-10 w-10 rounded-xl border border-border/40 bg-background/50 hover:bg-accent hover:text-accent-foreground transition-all" />
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
					Overview
				</h1>
				<p className="text-sm font-medium text-muted-foreground/80">
					Welcome back to your command center.
				</p>
			</div>
		</div>
		<div className="flex items-center gap-3">
			<div className="hidden md:flex items-center gap-2 rounded-full border border-border/40 bg-background/50 px-3 py-1.5">
				<div className="h-2 w-2 rounded-full bg-emerald-500" />
				<span className="text-xs font-medium">System Operational</span>
			</div>
			<ModeToggle />
			<OrganizationSwitcher
				appearance={{
					elements: {
						rootBox: "flex justify-center items-center",
						organizationSwitcherTrigger:
							"h-10 px-3 rounded-xl border border-border/40 bg-background/50 hover:bg-accent transition-all",
					},
				}}
				hidePersonal={true}
			/>
		</div>
	</header>
);
