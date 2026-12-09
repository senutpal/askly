"use client";

import { ChevronRight, FileText, Plus } from "lucide-react";
import Link from "next/link";

type KnowledgeFile = {
	id: string;
	name: string;
	type: string;
};

const linkClass =
	"inline-flex items-center gap-1 rounded-sm text-xs font-medium text-link-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1";

const rowClass =
	"flex min-w-0 items-center gap-3 rounded-md border border-hairline bg-surface-1 p-3 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1";

export const OverviewKnowledge = ({
	files,
}: {
	files: { page: KnowledgeFile[] } | undefined;
}) => (
	<section className="rounded-lg border border-hairline bg-surface-1">
		<div className="flex items-center justify-between gap-4 border-b border-hairline px-4 py-3">
			<h2 className="text-sm font-medium text-foreground">Knowledge base</h2>
			<Link href="/files" className={linkClass}>
				Manage
				<ChevronRight className="size-3.5" strokeWidth={1.5} />
			</Link>
		</div>
		<div className="p-4">
			{files === undefined ? (
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className="h-14 animate-pulse rounded-md bg-surface-2"
						/>
					))}
				</div>
			) : files.page.length === 0 ? (
				<p className="py-8 text-center text-sm text-ink-subtle">
					No documents in the knowledge base.
				</p>
			) : (
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{files.page.slice(0, 3).map((file) => (
						<Link key={file.id} href="/files" className={rowClass}>
							<span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink-subtle">
								<FileText className="size-4" strokeWidth={1.5} />
							</span>
							<span className="min-w-0">
								<span className="block truncate text-sm font-medium text-foreground">
									{file.name}
								</span>
								<span className="block text-xs text-ink-subtle">
									{file.type}
								</span>
							</span>
						</Link>
					))}
					<Link
						href="/files"
						className="flex items-center justify-center gap-2 rounded-md border border-dashed border-hairline-strong p-3 text-sm font-medium text-ink-subtle transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1"
					>
						<Plus className="size-4" strokeWidth={1.5} />
						Add document
					</Link>
				</div>
			)}
		</div>
	</section>
);
