"use client";

import { api } from "@workspace/backend/api";
import type { PublicFile } from "@workspace/backend/types";
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@workspace/ui";
import { useMutation } from "convex/react";
import { AlertTriangle, FileIcon, Trash2 } from "lucide-react";
import { useState } from "react";

interface DeleteFileDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	file: PublicFile | null;
	onDeleted?: () => void;
}

export const DeleteFileDialog = ({
	open,
	onOpenChange,
	file,
	onDeleted,
}: DeleteFileDialogProps) => {
	const deleteFile = useMutation(api.private.files.deleteFile);

	const [isDeleting, setIsDeleting] = useState(false);

	const handleDelete = async () => {
		if (!file) {
			return;
		}

		setIsDeleting(true);

		try {
			await deleteFile({ entryId: file.id });
			onDeleted?.();
			onOpenChange(false);
		} catch (error) {
			console.error(error);
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
						<Trash2 className="size-5" />
					</div>
					<DialogTitle className="text-lg">Delete file</DialogTitle>
					<DialogDescription>
						This permanently removes the file and its indexed content.
					</DialogDescription>
				</DialogHeader>
				{file && (
					<div className="space-y-3 py-2">
						<div className="flex items-center gap-3 rounded-lg border border-hairline bg-surface-2 p-3">
							<div className="flex size-9 items-center justify-center rounded-md border border-hairline bg-surface-1 text-ink-subtle">
								<FileIcon className="size-4" />
							</div>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-medium text-foreground">
									{file.name}
								</p>
								<p className="font-mono text-xs tabular-nums text-ink-subtle">
									{file.type.toUpperCase()} · {file.size}
								</p>
							</div>
						</div>
						<div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-destructive">
							<AlertTriangle className="mt-0.5 size-4 shrink-0" />
							<p className="text-sm font-medium">
								This file will be permanently removed from your knowledge base.
							</p>
						</div>
					</div>
				)}

				<DialogFooter className="gap-2">
					<Button
						className="h-10"
						disabled={isDeleting}
						onClick={() => onOpenChange(false)}
						variant="outline"
					>
						Cancel
					</Button>
					<Button
						className="h-10"
						disabled={isDeleting || !file}
						onClick={handleDelete}
						variant="destructive"
					>
						{isDeleting ? "Deleting" : "Delete file"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
