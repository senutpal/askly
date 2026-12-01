import { Badge } from "@workspace/ui";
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
		<Badge className={className} title={language} variant="secondary">
			<GlobeIcon aria-hidden="true" />
			{code}
		</Badge>
	);
};
