"use client";

import { Button } from "@workspace/ui";
import { Loader2Icon } from "lucide-react";

interface CrawlProgressStepProps {
	pagesVisited?: number;
	resourcesFound?: number;
	onCancel?: () => void;
	isCancelling?: boolean;
}

export const CrawlProgressStep = ({
	pagesVisited = 0,
	resourcesFound = 0,
	onCancel,
	isCancelling = false,
}: CrawlProgressStepProps) => {
	return (
		<div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-hairline bg-surface-1 px-6 py-10">
			<div className="flex size-12 items-center justify-center rounded-full border border-hairline bg-surface-2 text-primary">
				<Loader2Icon className="size-6 animate-spin" />
			</div>
			<div className="space-y-1 text-center">
				<p className="text-sm font-medium text-foreground">
					Scanning the website
				</p>
				<p className="text-xs tabular-nums text-ink-subtle">
					{pagesVisited > 0
						? `${pagesVisited} page${pagesVisited === 1 ? "" : "s"} scanned · ${resourcesFound} resource${resourcesFound === 1 ? "" : "s"} found`
						: "Starting crawl"}
				</p>
			</div>
			{onCancel && (
				<Button
					disabled={isCancelling}
					onClick={onCancel}
					size="sm"
					variant="outline"
				>
					{isCancelling ? "Cancelling" : "Cancel crawl"}
				</Button>
			)}
		</div>
	);
};
