"use client";

import { Button } from "@workspace/ui";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import type { AnswerRating } from "@/features/widget/hooks/use-widget-csat";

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
			className={`h-8 w-8 rounded-full ${
				value === "up"
					? "bg-emerald-50 text-emerald-600"
					: "text-gray-400 hover:bg-gray-100 hover:text-gray-700"
			}`}
			onClick={() => onRate("up")}
			size="icon"
			type="button"
			variant="ghost"
		>
			<ThumbsUp className="size-3.5" />
		</Button>
		<Button
			aria-label="This answer was not helpful"
			aria-pressed={value === "down"}
			className={`h-8 w-8 rounded-full ${
				value === "down"
					? "bg-rose-50 text-rose-600"
					: "text-gray-400 hover:bg-gray-100 hover:text-gray-700"
			}`}
			onClick={() => onRate("down")}
			size="icon"
			type="button"
			variant="ghost"
		>
			<ThumbsDown className="size-3.5" />
		</Button>
	</div>
);
