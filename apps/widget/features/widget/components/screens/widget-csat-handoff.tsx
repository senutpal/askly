"use client";

import { Button } from "@workspace/ui";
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
	<div className="border-t border-gray-100 bg-gray-50 px-4 py-3">
		<p className="text-xs font-medium text-gray-700">
			How was the help you received?
		</p>
		<div className="mt-2 flex items-center gap-1">
			{RATINGS.map((rating) => (
				<Button
					aria-label={`Rate ${rating} out of 5`}
					aria-pressed={value === rating}
					className="h-8 w-8 rounded-full hover:bg-amber-50"
					key={rating}
					onClick={() => onRate(rating)}
					size="icon"
					type="button"
					variant="ghost"
				>
					<Star
						className={`size-4 ${
							value !== null && value >= rating
								? "fill-amber-400 text-amber-400"
								: "text-gray-300"
						}`}
					/>
				</Button>
			))}
			{value !== null && (
				<span className="ml-2 text-[11px] text-gray-500">
					Thanks for the feedback
				</span>
			)}
		</div>
	</div>
);
