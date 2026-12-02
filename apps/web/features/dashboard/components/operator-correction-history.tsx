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
		return <p className="text-muted-foreground">Loading…</p>;
	}
	if (corrections.length === 0) {
		return <p className="text-muted-foreground">No corrections yet.</p>;
	}

	return (
		<div className="flex flex-col gap-2">
			<ul className="flex flex-col gap-2">
				{corrections.map((entry) => (
					<li
						className="rounded-md border border-border p-2 text-muted-foreground"
						key={entry._id}
					>
						<div className="flex items-center justify-between gap-2">
							<span className="font-medium text-foreground">
								{entry.actor.name ?? entry.actor.email ?? entry.actor.subject}
							</span>
							<span className="text-xs">{formatTime(entry._creationTime)}</span>
						</div>
						{entry.before !== undefined && (
							<p className="mt-1">
								<span className="font-medium">Before: </span>
								{entry.before}
							</p>
						)}
						{entry.after !== undefined && (
							<p className="mt-1">
								<span className="font-medium">After: </span>
								{entry.after}
							</p>
						)}
					</li>
				))}
			</ul>
			{status === "CanLoadMore" && (
				<Button onClick={() => loadMore(10)} type="button" variant="outline">
					Load more
				</Button>
			)}
			{status === "LoadingMore" && (
				<p className="text-muted-foreground">Loading…</p>
			)}
		</div>
	);
};
