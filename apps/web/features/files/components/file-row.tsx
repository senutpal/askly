"use client";

import type { PublicFile } from "@workspace/backend/types";
import {
	Badge,
	Button,
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
	TableCell,
	TableRow,
} from "@workspace/ui";
import { FileIcon, MoreHorizontalIcon, TrashIcon } from "lucide-react";
import { formatRevisionDate } from "@/lib/format-revision-date";

export const FileRow = ({
	file,
	onDelete,
}: {
	file: PublicFile;
	onDelete: (file: PublicFile) => void;
}) => (
	<TableRow className="group border-border/50 transition-colors hover:bg-muted/50">
		<TableCell className="px-6 py-4 font-semibold">
			<div className="flex items-center gap-4">
				<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
					<FileIcon className="h-5 w-5" />
				</div>
				<div className="min-w-0">
					<p className="truncate text-base">{file.name}</p>
					{file.revisedAt ? (
						<p className="text-xs text-muted-foreground">
							Revised {formatRevisionDate(file.revisedAt)}
						</p>
					) : null}
				</div>
			</div>
		</TableCell>
		<TableCell className="px-6 py-4">
			<Badge
				className="rounded-md bg-muted px-2 py-1 font-mono text-xs font-normal text-muted-foreground hover:bg-muted"
				variant="secondary"
			>
				{file.type.toUpperCase()}
			</Badge>
		</TableCell>
		<TableCell className="px-6 py-4 text-muted-foreground font-mono text-sm">
			{file.size}
		</TableCell>
		<TableCell className="px-6 py-4">
			{file.status === "processing" ? (
				<Badge
					className="rounded-md border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-mono text-xs font-normal"
					variant="outline"
				>
					<span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
					PROCESSING
				</Badge>
			) : file.status === "error" ? (
				<Badge
					className="rounded-md border-destructive/20 bg-destructive/10 text-destructive font-mono text-xs font-normal"
					variant="outline"
				>
					ERROR
				</Badge>
			) : (
				<Badge
					className="rounded-md border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-xs font-normal"
					variant="outline"
				>
					READY
				</Badge>
			)}
		</TableCell>
		<TableCell className="px-6 py-4 text-right">
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						className="h-8 w-8 p-0 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
						size="sm"
						variant="ghost"
					>
						<MoreHorizontalIcon className="h-4 w-4" />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-40 rounded-xl">
					<DropdownMenuItem
						className="text-destructive focus:text-destructive"
						onClick={() => onDelete(file)}
					>
						<TrashIcon className="mr-2 h-4 w-4" />
						Delete
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</TableCell>
	</TableRow>
);
