import type { Doc } from "@workspace/backend/types";
import { cn } from "@workspace/ui/lib/utils";

const steps = [
	{ status: "unresolved", label: "Open" },
	{ status: "escalated", label: "Escalated" },
	{ status: "resolved", label: "Resolved" },
] as const;

export const StatusRail = ({
	status,
}: {
	status: Doc<"conversations">["status"];
}) => {
	const currentIndex = steps.findIndex((step) => step.status === status);

	return (
		<div
			aria-label={`Conversation status: ${status}`}
			className="hidden items-center gap-2 sm:flex"
			role="img"
		>
			{steps.map((step, index) => (
				<div className="flex items-center gap-1" key={step.status}>
					<span
						className={cn(
							"h-1.5 w-4 rounded-full bg-muted",
							index <= currentIndex && "bg-primary",
						)}
					/>
					<span
						className={cn(
							"text-[10px] uppercase tracking-wide text-muted-foreground",
							index === currentIndex && "font-semibold text-foreground",
						)}
					>
						{step.label}
					</span>
				</div>
			))}
		</div>
	);
};
