"use client";

import { Button } from "@workspace/ui";
import { cn } from "@workspace/ui/lib/utils";
import {
	AudioWaveform,
	Command,
	HelpCircle,
	LayoutGrid,
	MoreHorizontal,
	Settings2,
} from "lucide-react";
import Link from "next/link";

type ActionStatus = "active" | "inactive" | "pending" | "neutral";
type ActionIcon = React.ComponentType<{ className?: string }>;

const ActionTile = ({
	icon: Icon,
	title,
	subtitle,
	href,
	status,
}: {
	icon: ActionIcon;
	title: string;
	subtitle: string;
	href: string;
	status: ActionStatus;
}) => {
	const statusColor = {
		active: "bg-emerald-500",
		inactive: "bg-destructive",
		pending: "bg-amber-500",
		neutral: "bg-muted-foreground",
	};

	return (
		<Link href={href} className="block h-full">
			<div className="group flex h-full items-center gap-4 rounded-2xl border border-border/50 bg-background/50 p-4 transition-all hover:bg-accent hover:border-border/80">
				<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground transition-colors group-hover:bg-background group-hover:shadow-sm">
					<Icon className="h-5 w-5" />
				</div>
				<div className="min-w-0 flex-1">
					<h4 className="text-sm font-medium leading-none text-foreground">
						{title}
					</h4>
					<p className="mt-1 text-xs text-muted-foreground truncate">
						{subtitle}
					</p>
				</div>
				{status !== "neutral" && (
					<div className={cn("h-2 w-2 rounded-full", statusColor[status])} />
				)}
				{status === "neutral" && (
					<MoreHorizontal className="h-4 w-4 text-muted-foreground/50" />
				)}
			</div>
		</Link>
	);
};

export const OverviewQuickActions = ({
	hasWidgetSettings,
	hasVapiPlugin,
}: {
	hasWidgetSettings: boolean;
	hasVapiPlugin: boolean;
}) => (
	<div className="flex flex-col gap-6 md:col-span-12 lg:col-span-4">
		<div className="rounded-3xl border border-border/40 bg-card/50 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
			<h3 className="mb-6 font-semibold tracking-tight">Quick Actions</h3>
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
				<ActionTile
					icon={LayoutGrid}
					title="Widget Design"
					subtitle="Customize appearance"
					href="/customization"
					status={hasWidgetSettings ? "active" : "pending"}
				/>
				<ActionTile
					icon={Command}
					title="Integrations"
					subtitle="Connect your apps"
					href="/integrations"
					status="active"
				/>
				<ActionTile
					icon={AudioWaveform}
					title="Voice Engine"
					subtitle={hasVapiPlugin ? "Connected to Vapi" : "Setup Required"}
					href="/plugins/vapi"
					status={hasVapiPlugin ? "active" : "inactive"}
				/>
				<ActionTile
					icon={Settings2}
					title="Settings"
					subtitle="General configuration"
					href="/customization"
					status="neutral"
				/>
			</div>
		</div>

		<div className="relative overflow-hidden rounded-3xl bg-neutral-100 dark:bg-neutral-800 p-6 text-primary/80 shadow-lg">
			<div className="relative z-10">
				<HelpCircle className="mb-4 h-6 w-6" />
				<h3 className="mb-1 text-lg font-semibold">Need Help ?</h3>
				<p className="mb-4 text-sm">Check Our Technical Documentation</p>
				<Button asChild variant="secondary">
					<Link href="/docs">View Docs</Link>
				</Button>
			</div>
		</div>
	</div>
);
