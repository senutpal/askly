import type { LucideIcon } from "lucide-react";
import React from "react";

interface AlertBadgeProps {
	text: string;
	icon: LucideIcon;
	variant?: "error" | "warning" | "info";
}

export const AlertBadge = React.memo<AlertBadgeProps>(
	({ text, icon: Icon, variant = "error" }) => {
		const variantStyles = {
			error: "bg-destructive/10 border-destructive/25 text-destructive",
			warning:
				"bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300",
			info: "bg-primary/10 border-primary/25 text-link-accent",
		};

		return (
			<div
				className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${variantStyles[variant]}`}
			>
				<Icon className="size-3.5 shrink-0" />
				<span>{text}</span>
			</div>
		);
	},
);

AlertBadge.displayName = "AlertBadge";
