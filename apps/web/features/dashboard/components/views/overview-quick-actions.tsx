"use client";

import { Button } from "@workspace/ui";
import { cn } from "@workspace/ui/lib/utils";
import { AudioWaveform, Command, LayoutGrid, Settings2 } from "lucide-react";
import Link from "next/link";

type ActionStatus = "active" | "attention" | "neutral";
type ActionIcon = React.ComponentType<{
	className?: string;
	strokeWidth?: number;
}>;

const statusStyles: Record<ActionStatus, string> = {
	active: "bg-success",
	attention: "bg-warning",
	neutral: "",
};

const statusLabels: Record<ActionStatus, string | null> = {
	active: "Active",
	attention: "Needs setup",
	neutral: null,
};

const tileClass =
	"group flex items-center gap-3 rounded-md border border-hairline bg-surface-1 p-3 transition-colors hover:bg-surface-2 active:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1";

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
	const statusLabel = statusLabels[status];

	return (
		<Link href={href} className={tileClass}>
			<span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted transition-colors group-hover:text-foreground">
				<Icon className="size-4" strokeWidth={1.5} />
			</span>
			<span className="min-w-0 flex-1">
				<span className="block truncate text-sm font-medium text-foreground">
					{title}
				</span>
				<span className="mt-1 block truncate text-xs text-ink-subtle">
					{subtitle}
				</span>
			</span>
			{statusLabel ? (
				<span className="flex shrink-0 items-center gap-2">
					<span
						aria-hidden="true"
						className={cn("size-1.5 rounded-full", statusStyles[status])}
					/>
					<span className="text-[11px] font-medium text-ink-subtle">
						{statusLabel}
					</span>
				</span>
			) : null}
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
	<div className="flex flex-col gap-4 md:col-span-12 lg:col-span-4 lg:gap-6">
		<section className="rounded-lg border border-hairline bg-surface-1 p-4">
			<h2 className="text-sm font-medium text-foreground">Quick actions</h2>
			<div className="mt-3 grid gap-2">
				<ActionTile
					icon={LayoutGrid}
					title="Widget design"
					subtitle="Customize appearance"
					href="/customization"
					status={hasWidgetSettings ? "active" : "attention"}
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
					title="Voice engine"
					subtitle={hasVapiPlugin ? "Connected" : "Setup required"}
					href="/plugins/vapi"
					status={hasVapiPlugin ? "active" : "attention"}
				/>
				<ActionTile
					icon={Settings2}
					title="Settings"
					subtitle="General configuration"
					href="/customization"
					status="neutral"
				/>
			</div>
		</section>

		<section className="rounded-lg border border-hairline bg-surface-2 p-5">
			<h2 className="text-sm font-medium text-foreground">Need help?</h2>
			<p className="mt-1 text-xs leading-5 text-ink-muted">
				Read the setup guides and API reference.
			</p>
			<Button asChild variant="outline" size="sm" className="mt-4">
				<Link href="/docs">View docs</Link>
			</Button>
		</section>
	</div>
);
