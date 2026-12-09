import type { Doc } from "@workspace/backend/types";
import { Button, Hint } from "@workspace/ui";
import { cn } from "@workspace/ui/lib/utils";

const statusConfig = {
	resolved: {
		dot: "bg-success",
		hint: "Mark as unresolved",
		label: "Resolved",
	},
	escalated: {
		dot: "bg-error",
		hint: "Mark as resolved",
		label: "Escalated",
	},
	unresolved: {
		dot: "bg-warning",
		hint: "Mark as escalated",
		label: "Unresolved",
	},
} as const;

export const ConversationStatusButton = ({
	status,
	onclick,
	disabled,
}: {
	status: Doc<"conversations">["status"];
	onclick: () => void;
	disabled?: boolean;
}) => {
	const config = statusConfig[status];

	return (
		<Hint text={config.hint}>
			<Button
				className="border-hairline bg-surface-1 text-ink-muted hover:bg-surface-2 hover:text-foreground"
				disabled={disabled}
				onClick={onclick}
				size="sm"
				variant="outline"
			>
				<span
					aria-hidden="true"
					className={cn("size-1.5 shrink-0 rounded-full", config.dot)}
				/>
				{config.label}
			</Button>
		</Hint>
	);
};
