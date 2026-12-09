import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@workspace/ui";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export const HelpCenterMessage = ({
	icon: Icon,
	title,
	description,
	children,
}: {
	icon: LucideIcon;
	title: string;
	description: string;
	children?: ReactNode;
}) => {
	return (
		<Empty className="rounded-2xl border border-solid border-hairline bg-surface-1">
			<EmptyHeader>
				<EmptyMedia
					className="border border-hairline bg-surface-2 text-ink-muted"
					variant="icon"
				>
					<Icon aria-hidden="true" />
				</EmptyMedia>
				<EmptyTitle className="text-foreground">{title}</EmptyTitle>
				<EmptyDescription className="text-ink-muted">
					{description}
				</EmptyDescription>
			</EmptyHeader>
			{children ? <EmptyContent>{children}</EmptyContent> : null}
		</Empty>
	);
};
