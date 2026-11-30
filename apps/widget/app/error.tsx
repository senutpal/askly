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
		<div className="flex h-full w-full items-center justify-center p-6">
			<div className="max-w-sm space-y-4 text-center">
				<h1 className="text-2xl font-semibold tracking-tight">
					Something went wrong
				</h1>
				<p className="text-sm text-muted-foreground">
					The chat could not load. Try again.
				</p>
				<Button onClick={reset}>Try again</Button>
			</div>
		</div>
	);
}
