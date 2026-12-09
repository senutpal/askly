"use client";

import { cn } from "@workspace/ui";
import { useConvexConnectionState } from "convex/react";

export const WidgetStatusBadge = () => {
	const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
	const isOnline = isWebSocketConnected;
	const label = isOnline
		? "Online"
		: hasEverConnected
			? "Reconnecting"
			: "Connecting";

	return (
		<span className="flex items-center gap-1.5 text-[10px] font-medium text-ink-subtle">
			<span
				aria-hidden="true"
				className={cn(
					"block h-1.5 w-1.5 rounded-full",
					isOnline ? "bg-success" : "bg-warning",
				)}
			/>
			{label}
		</span>
	);
};
