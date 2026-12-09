"use client";

import { Button } from "@workspace/ui";
import Link from "next/link";
import { useEffect } from "react";

import { describeError, logger } from "@/lib/logger";

export default function DashboardError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	useEffect(() => {
		logger.error("dashboard render error", {
			error: describeError(error),
			digest: error.digest ?? "none",
		});
	}, [error]);

	return (
		<div className="flex min-h-[60vh] w-full items-center justify-center bg-canvas p-6 text-foreground">
			<div className="w-full max-w-md rounded-xl border border-hairline bg-surface-1 p-6 text-center">
				<h1 className="text-xl font-semibold tracking-tight">
					Something went wrong
				</h1>
				<p className="mt-2 text-sm text-ink-muted">
					The dashboard could not load this page. Try again or return to the
					overview.
				</p>
				<div className="mt-5 flex justify-center gap-3">
					<Button onClick={reset}>Try again</Button>
					<Button asChild variant="outline">
						<Link href="/">Back to overview</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}
