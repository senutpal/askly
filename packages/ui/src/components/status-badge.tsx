import React from "react";

interface StatusBadgeProps {
	children: React.ReactNode;
}

export const StatusBadge = React.memo<StatusBadgeProps>(({ children }) => {
	return (
		<div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-muted">
			<span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
			<span>{children}</span>
		</div>
	);
});

StatusBadge.displayName = "StatusBadge";
