"use client";

import { api } from "@workspace/backend/api";
import { Button } from "@workspace/ui";
import { usePaginatedQuery } from "convex/react";

const formatTime = (timestamp: number): string =>
	new Date(timestamp).toLocaleString();

export const OperatorCorrectionHistory = ({
	messageId,
}: {
	messageId: string;
}) => {
	const {
		results: corrections,
		status,
		loadMore,
	} = usePaginatedQuery(
		api.private.messageCorrections.listMessageCorrections,
		{ messageId },
		{ initialNumItems: 10 },
	);

	if (status === "LoadingFirstPage") {
		return <p className="text-sm text-ink-subtle">Loading…</p>;
	}
	if (corrections.length === 0) {
		return <p className="text-sm text-ink-subtle">No corrections yet.</p>;
	}

	return (
		<div className="flex flex-col gap-2">
			<ul className="flex flex-col gap-2">
				{corrections.map((entry) => (
					<li
						className="flex flex-col gap-2 rounded-md border border-hairline bg-surface-2 p-3"
						key={entry._id}
					>
						<div className="flex items-baseline justify-between gap-3">
							<span className="truncate text-xs font-medium text-foreground">
								{entry.actor.name ?? entry.actor.email ?? entry.actor.subject}
							</span>
							<span className="shrink-0 text-xs tabular-nums text-ink-subtle">
								{formatTime(entry._creationTime)}
							</span>
						</div>
						{entry.before !== undefined && (
							<p className="text-xs leading-5 text-ink-muted">
								<span className="font-medium text-ink-subtle">Before: </span>
								{entry.before}
							</p>
						)}
						{entry.after !== undefined && (
							<p className="text-xs leading-5 text-ink-muted">
								<span className="font-medium text-ink-subtle">After: </span>
								{entry.after}
							</p>
						)}
					</li>
				))}
			</ul>
			{status === "CanLoadMore" && (
				<Button
					className="w-full active:bg-surface-3"
					onClick={() => loadMore(10)}
					type="button"
					variant="outline"
				>
					Load more
				</Button>
			)}
			{status === "LoadingMore" && (
				<p className="text-xs text-ink-subtle">Loading…</p>
			)}
		</div>
	);
};
