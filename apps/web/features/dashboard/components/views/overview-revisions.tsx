"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { formatRevisionDate } from "@/lib/format-revision-date";

type DocumentRevision = {
	documentKey: string;
	title: string;
	revisedAt: number;
};

export const OverviewRevisions = ({
	revisions,
}: {
	revisions: DocumentRevision[] | undefined;
}) => (
	<section className="rounded-lg border border-hairline bg-surface-1">
		<div className="flex items-center justify-between gap-4 border-b border-hairline px-4 py-3">
			<h2 className="text-sm font-medium text-foreground">Recent updates</h2>
			<Link
				href="/files"
				className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-link-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1"
			>
				Manage
				<ChevronRight className="size-3.5" strokeWidth={1.5} />
			</Link>
		</div>
		<div className="px-4">
			{revisions === undefined ? (
				<div className="flex flex-col gap-2 py-4">
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className="h-10 animate-pulse rounded-md bg-surface-2"
						/>
					))}
				</div>
			) : revisions.length === 0 ? (
				<p className="py-8 text-center text-sm text-ink-subtle">
					No document revisions yet.
				</p>
			) : (
				<div className="divide-y divide-hairline">
					{revisions.slice(0, 5).map((revision) => (
						<div
							key={`${revision.documentKey}-${revision.revisedAt}`}
							className="flex items-center justify-between gap-4 py-3"
						>
							<p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
								{revision.title}
							</p>
							<span className="shrink-0 text-xs tabular-nums text-ink-subtle">
								{formatRevisionDate(revision.revisedAt)}
							</span>
						</div>
					))}
				</div>
			)}
		</div>
	</section>
);
