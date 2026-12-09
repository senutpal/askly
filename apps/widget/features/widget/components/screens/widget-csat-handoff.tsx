"use client";

import { Button, cn } from "@workspace/ui";
import { Star } from "lucide-react";
import type { HandoffRating } from "@/features/widget/hooks/use-widget-csat";

const RATINGS: HandoffRating[] = [1, 2, 3, 4, 5];

export const WidgetCsatHandoff = ({
	value,
	onRate,
}: {
	value: HandoffRating | null;
	onRate: (value: HandoffRating) => void;
}) => (
	<div className="border-t border-hairline bg-surface-2 px-4 py-3">
		<p className="text-xs font-medium text-ink-muted">
			How was the help you received?
		</p>
		<div className="mt-2 flex items-center gap-1">
			{RATINGS.map((rating) => (
				<Button
					aria-label={`Rate ${rating} out of 5`}
					aria-pressed={value === rating}
					className="size-10 rounded-full transition-[background-color,transform] duration-150 hover:bg-surface-3 active:scale-[0.97]"
					key={rating}
					onClick={() => onRate(rating)}
					size="icon"
					type="button"
					variant="ghost"
				>
					<Star
						className={cn(
							"size-4",
							value !== null && value >= rating
								? "fill-current text-warning"
								: "text-ink-tertiary",
						)}
					/>
				</Button>
			))}
			{value !== null && (
				<span className="ml-2 text-[11px] text-ink-subtle">
					Thanks for the feedback
				</span>
			)}
		</div>
	</div>
);
