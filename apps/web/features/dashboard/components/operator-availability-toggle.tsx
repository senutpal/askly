"use client";

import { cn, SidebarMenuButton, SidebarMenuItem } from "@workspace/ui";
import { useState } from "react";
import { useOperatorPresence } from "@/hooks/use-operator-presence";

export const OperatorAvailabilityToggle = () => {
	const { canSetStatus, isUpdating, status, updateStatus } =
		useOperatorPresence();
	const [error, setError] = useState<string | null>(null);

	if (!canSetStatus) return null;

	const isAvailable = status === "available";

	return (
		<SidebarMenuItem>
			<SidebarMenuButton
				aria-label="Available for handoffs"
				aria-pressed={isAvailable}
				className="h-8 rounded-md px-2 text-[13px] text-ink-subtle hover:bg-surface-3! hover:text-foreground! group-data-[collapsible=icon]:justify-center"
				disabled={isUpdating}
				onClick={() => {
					setError(null);
					void updateStatus(isAvailable ? "away" : "available").catch(() =>
						setError("Couldn't update availability. Try again."),
					);
				}}
				tooltip={isAvailable ? "Available for handoffs" : "Away from handoffs"}
				type="button"
			>
				<span
					aria-hidden="true"
					className={cn(
						"size-1.5 shrink-0 rounded-full",
						isAvailable ? "bg-success" : "bg-warning",
					)}
				/>
				<span className="truncate group-data-[collapsible=icon]:hidden">
					{isAvailable ? "Available" : "Away"}
				</span>
			</SidebarMenuButton>
			{error && (
				<span role="alert" className="px-2 text-xs text-error">
					{error}
				</span>
			)}
		</SidebarMenuItem>
	);
};
