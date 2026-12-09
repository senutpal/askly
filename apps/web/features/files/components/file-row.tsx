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

const statusBadgeClass =
	"rounded-md border font-mono text-[11px] font-normal uppercase";

export const FileRow = ({
	file,
	onDelete,
}: {
	file: PublicFile;
	onDelete: (file: PublicFile) => void;
}) => (
	<TableRow className="group border-hairline transition-colors hover:bg-surface-2">
		<TableCell className="px-6 py-4">
			<div className="flex items-center gap-3">
				<div className="flex size-9 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted transition-colors group-hover:border-hairline-strong group-hover:text-foreground">
					<FileIcon className="size-4" />
				</div>
				<div className="min-w-0">
					<p className="truncate text-sm font-medium text-foreground">
						{file.name}
					</p>
					{file.revisedAt ? (
						<p className="text-xs tabular-nums text-ink-subtle">
							Revised {formatRevisionDate(file.revisedAt)}
						</p>
					) : null}
				</div>
			</div>
		</TableCell>
		<TableCell className="px-6 py-4">
			<Badge
				className="rounded-md font-mono text-[11px] font-normal"
				variant="secondary"
			>
				{file.type.toUpperCase()}
			</Badge>
		</TableCell>
		<TableCell className="px-6 py-4 font-mono text-xs tabular-nums text-ink-subtle">
			{file.size}
		</TableCell>
		<TableCell className="px-6 py-4">
			{file.status === "processing" ? (
				<Badge
					className={`${statusBadgeClass} border-hairline bg-surface-2 text-warning`}
					variant="outline"
				>
					<span className="mr-1 inline-block size-1.5 animate-pulse rounded-full bg-warning" />
					Processing
				</Badge>
			) : file.status === "error" ? (
				<Badge
					className={`${statusBadgeClass} border-destructive/20 bg-destructive/10 text-destructive`}
					variant="outline"
				>
					Error
				</Badge>
			) : (
				<Badge
					className={`${statusBadgeClass} border-hairline bg-surface-2 text-success`}
					variant="outline"
				>
					Ready
				</Badge>
			)}
		</TableCell>
		<TableCell className="px-6 py-4 text-right">
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						aria-label={`Actions for ${file.name}`}
						className="opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
						size="icon-sm"
						variant="ghost"
					>
						<MoreHorizontalIcon />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-40">
					<DropdownMenuItem
						className="text-destructive focus:text-destructive"
						onClick={() => onDelete(file)}
					>
						<TrashIcon />
						Delete
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</TableCell>
	</TableRow>
);
