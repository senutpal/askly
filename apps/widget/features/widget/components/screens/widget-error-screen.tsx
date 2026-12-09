"use client";

import { Button } from "@workspace/ui";
import { useAtomValue } from "jotai";
import { AlertTriangleIcon } from "lucide-react";
import { errorMessageAtom } from "@/features/widget/atoms/widget-atoms";

export const WidgetErrorScreen = ({ onRetry }: { onRetry: () => void }) => {
	const errorMessage = useAtomValue(errorMessageAtom);

	return (
		<div className="flex h-full w-full flex-col items-center justify-center gap-y-6 bg-surface-1 p-8 text-center">
			<div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-1 ring-destructive/20">
				<AlertTriangleIcon className="h-8 w-8" strokeWidth={1.5} />
			</div>
			<div className="max-w-[260px] space-y-2">
				<h1 className="text-lg font-semibold tracking-tight text-foreground">
					Something went wrong
				</h1>
				<p
					role="alert"
					aria-live="polite"
					className="text-sm leading-relaxed text-ink-subtle"
				>
					{errorMessage || "We couldn't load the widget. Please try again."}
				</p>
			</div>
			<Button
				onClick={onRetry}
				variant="outline"
				className="h-10 rounded-xl px-5"
			>
				Try again
			</Button>
		</div>
	);
};
