import { Badge } from "@workspace/ui";
import { cn } from "@workspace/ui/lib/utils";
import { GlobeIcon } from "lucide-react";

export const LanguageBadge = ({
	language,
	className,
}: {
	language?: string | null;
	className?: string;
}) => {
	if (!language) return null;

	const code = language.split("-")[0]?.toUpperCase() ?? language.toUpperCase();

	return (
		<Badge
			className={cn(
				"border-hairline bg-surface-2 px-1.5 py-0 text-[10px] font-medium tabular-nums text-ink-subtle",
				className,
			)}
			title={language}
			variant="secondary"
		>
			<GlobeIcon aria-hidden="true" />
			{code}
		</Badge>
	);
};
