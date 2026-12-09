"use client";

import type { AiProviderDefinition } from "@workspace/backend/types";
import { cn } from "@workspace/ui";
import { CheckCircle2 } from "lucide-react";

interface AiProviderCardProps {
	definition: AiProviderDefinition;
	isSelected: boolean;
	onSelect: () => void;
}

export const AiProviderCard = ({
	definition,
	isSelected,
	onSelect,
}: AiProviderCardProps) => {
	return (
		<button
			aria-pressed={isSelected}
			className={cn(
				"flex h-full flex-col items-start gap-1.5 rounded-lg border p-4 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
				isSelected
					? "border-primary bg-primary/5"
					: "border-hairline bg-surface-1 hover:border-hairline-strong hover:bg-surface-2",
			)}
			onClick={onSelect}
			type="button"
		>
			<span className="flex w-full items-center justify-between gap-2">
				<span className="text-sm font-medium">{definition.name}</span>
				{isSelected ? (
					<CheckCircle2 className="size-4 text-primary" aria-hidden="true" />
				) : null}
			</span>
			<span className="text-sm text-ink-subtle">{definition.description}</span>
		</button>
	);
};
