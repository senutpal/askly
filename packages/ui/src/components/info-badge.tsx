import React from "react";

interface InfoBadgeProps {
	text: string;
	icon?: string;
}

export const InfoBadge = React.memo<InfoBadgeProps>(({ text, icon }) => {
	return (
		<div className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-subtle">
			{icon && <span>{icon}</span>}
			<span>{text}</span>
		</div>
	);
});

InfoBadge.displayName = "InfoBadge";
