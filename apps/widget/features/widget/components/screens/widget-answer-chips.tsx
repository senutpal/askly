"use client";

import { Button } from "@workspace/ui";
import { BookOpen, ListOrdered, Type } from "lucide-react";

export type PedagogyMode = "simpler" | "steps" | "define";

const CHIPS: ReadonlyArray<{
	mode: PedagogyMode;
	label: string;
	icon: typeof Type;
}> = [
	{ mode: "simpler", label: "Explain simpler", icon: Type },
	{ mode: "steps", label: "Steps", icon: ListOrdered },
	{ mode: "define", label: "Define", icon: BookOpen },
];

export const WidgetAnswerChips = ({
	onSelect,
	disabled = false,
}: {
	onSelect: (mode: PedagogyMode) => void;
	disabled?: boolean;
}) => (
	<div className="mt-2 w-full flex flex-wrap gap-1.5">
		{CHIPS.map(({ icon: Icon, label, mode }) => (
			<Button
				aria-label={label}
				className="h-10 rounded-full border-hairline px-3.5 text-xs text-ink-muted transition-[background-color,border-color,color,transform] duration-150 hover:border-hairline-strong hover:bg-surface-2 hover:text-foreground"
				disabled={disabled}
				key={mode}
				onClick={() => onSelect(mode)}
				size="sm"
				type="button"
				variant="outline"
			>
				<Icon className="size-3.5" />
				{label}
			</Button>
		))}
	</div>
);
