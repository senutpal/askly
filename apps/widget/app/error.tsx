"use client";

import { Button } from "@workspace/ui";
import { useEffect } from "react";

export default function WidgetError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	useEffect(() => {
		console.error(error);
	}, [error]);

	return (
		<div className="flex h-full w-full items-center justify-center bg-canvas p-6 text-foreground">
			<div className="w-full max-w-sm rounded-xl border border-hairline bg-surface-1 p-6 text-center">
				<h1 className="text-lg font-semibold tracking-tight">
					Something went wrong
				</h1>
				<p className="mt-2 text-sm text-ink-muted">
					The chat could not load. Try again.
				</p>
				<div className="mt-5">
					<Button onClick={reset} size="sm">
						Try again
					</Button>
				</div>
			</div>
		</div>
	);
}
