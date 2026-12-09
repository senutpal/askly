"use client";

import { Button, cn } from "@workspace/ui";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import type { AnswerRating } from "@/features/widget/hooks/use-widget-csat";

const ratingButtonClass = (active: boolean, tone: "up" | "down") =>
	cn(
		"size-10 rounded-full transition-[background-color,color,transform] duration-150 active:scale-[0.97]",
		active
			? tone === "up"
				? "bg-primary/10 text-primary hover:bg-primary/15"
				: "bg-destructive/10 text-destructive hover:bg-destructive/15"
			: "text-ink-subtle hover:bg-surface-2 hover:text-foreground",
	);

export const WidgetCsatAnswer = ({
	value,
	onRate,
}: {
	value?: AnswerRating;
	onRate: (value: AnswerRating) => void;
}) => (
	<div className="flex items-center gap-0.5">
		<Button
			aria-label="This answer was helpful"
			aria-pressed={value === "up"}
			className={ratingButtonClass(value === "up", "up")}
			onClick={() => onRate("up")}
			size="icon"
			type="button"
			variant="ghost"
		>
			<ThumbsUp className="size-4" />
		</Button>
		<Button
			aria-label="This answer was not helpful"
			aria-pressed={value === "down"}
			className={ratingButtonClass(value === "down", "down")}
			onClick={() => onRate("down")}
			size="icon"
			type="button"
			variant="ghost"
		>
			<ThumbsDown className="size-4" />
		</Button>
	</div>
);
