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
	<div className="mt-2 w-full basis-full flex flex-wrap gap-1.5">
		{CHIPS.map(({ icon: Icon, label, mode }) => (
			<Button
				aria-label={label}
				className="rounded-full border-gray-200 px-3 py-1 text-xs text-gray-600 hover:bg-gray-50 hover:text-gray-900"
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
