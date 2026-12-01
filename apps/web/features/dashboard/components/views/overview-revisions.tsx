"use client";

import { ChevronRight, History } from "lucide-react";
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
	<div className="group relative overflow-hidden rounded-3xl border border-border/40 bg-card/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
		<div className="flex items-center justify-between border-b border-border/40 p-6">
			<div className="flex items-center gap-2">
				<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
					<History className="h-4 w-4" />
				</div>
				<h2 className="font-semibold tracking-tight">Recent updates</h2>
			</div>
			<Link
				href="/files"
				className="flex items-center text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
			>
				Manage <ChevronRight className="ml-1 h-3 w-3" />
			</Link>
		</div>
		<div className="p-6">
			{revisions === undefined ? (
				<div className="flex flex-col gap-2">
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className="h-12 rounded-xl bg-muted/50 animate-pulse"
						/>
					))}
				</div>
			) : revisions.length === 0 ? (
				<div className="text-center py-8">
					<p className="text-sm text-muted-foreground">
						No document revisions yet.
					</p>
				</div>
			) : (
				<div className="flex flex-col gap-2">
					{revisions.slice(0, 5).map((revision) => (
						<div
							key={`${revision.documentKey}-${revision.revisedAt}`}
							className="flex items-center justify-between gap-4 rounded-xl border border-border/50 bg-background/50 p-3 transition-colors hover:bg-accent/50"
						>
							<p className="min-w-0 flex-1 truncate text-sm font-medium leading-snug">
								{revision.title}
							</p>
							<span className="shrink-0 text-xs text-muted-foreground">
								revised on {formatRevisionDate(revision.revisedAt)}
							</span>
						</div>
					))}
				</div>
			)}
		</div>
	</div>
);
