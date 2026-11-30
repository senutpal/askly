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
		<span
			className={cn(
				"text-[10px] font-medium flex items-center gap-1",
				isOnline ? "text-green-500" : "text-amber-500",
			)}
		>
			<span
				className={cn(
					"block h-1.5 w-1.5 rounded-full",
					isOnline ? "bg-green-500" : "bg-amber-500 animate-pulse",
				)}
			/>
			{label}
		</span>
	);
};
