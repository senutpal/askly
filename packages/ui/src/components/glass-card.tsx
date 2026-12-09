import React from "react";
import { cn } from "../lib/utils";

interface GlassCardProps {
	children: React.ReactNode;
	className?: string;
}

export const GlassCard = React.memo<GlassCardProps>(
	({ children, className }) => {
		return (
			<div
				className={cn(
					"relative overflow-hidden rounded-xl border border-hairline bg-surface-1 shadow-xs dark:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.04)]",
					className,
				)}
			>
				{children}
			</div>
		);
	},
);

GlassCard.displayName = "GlassCard";
