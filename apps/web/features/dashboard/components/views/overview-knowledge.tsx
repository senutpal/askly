"use client";

import { ChevronRight, FileText, Sparkles } from "lucide-react";
import Link from "next/link";

type KnowledgeFile = {
	id: string;
	name: string;
	type: string;
};

export const OverviewKnowledge = ({
	files,
}: {
	files: { page: KnowledgeFile[] } | undefined;
}) => (
	<div className="group relative overflow-hidden rounded-3xl border border-border/40 bg-card/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
		<div className="flex items-center justify-between border-b border-border/40 p-6">
			<div className="flex items-center gap-2">
				<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
					<FileText className="h-4 w-4" />
				</div>
				<h2 className="font-semibold tracking-tight">Knowledge Base</h2>
			</div>
			<Link
				href="/files"
				className="flex items-center text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
			>
				Manage <ChevronRight className="ml-1 h-3 w-3" />
			</Link>
		</div>
		<div className="p-6">
			{files === undefined ? (
				<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className="h-14 rounded-xl bg-muted/50 animate-pulse"
						/>
					))}
				</div>
			) : files.page.length === 0 ? (
				<div className="text-center py-8">
					<p className="text-sm text-muted-foreground">No knowledge loaded.</p>
				</div>
			) : (
				<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
					{files.page.slice(0, 3).map((file) => (
						<div
							key={file.id}
							className="flex items-center gap-3 rounded-xl border border-border/50 bg-background/50 p-3 transition-colors hover:bg-accent/50"
						>
							<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
								<FileText className="h-4 w-4 text-muted-foreground" />
							</div>
							<div className="min-w-0">
								<p className="truncate text-sm font-medium">{file.name}</p>
								<p className="text-[10px] uppercase tracking-wider text-muted-foreground">
									{file.type}
								</p>
							</div>
						</div>
					))}
					<Link
						href="/files"
						className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 p-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
					>
						<Sparkles className="h-3 w-3" /> Add New
					</Link>
				</div>
			)}
		</div>
	</div>
);
