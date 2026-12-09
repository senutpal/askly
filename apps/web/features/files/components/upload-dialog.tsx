"use client";

import { api } from "@workspace/backend/api";
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Dropzone,
	DropzoneContent,
	DropzoneEmptyState,
	Input,
	Label,
	Switch,
} from "@workspace/ui";
import { useAction } from "convex/react";
import { CloudUpload, FileText, Tag } from "lucide-react";
import { useState } from "react";

interface UploadDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onFileUploaded?: () => void;
}

export const UploadDialog = ({
	open,
	onOpenChange,
	onFileUploaded,
}: UploadDialogProps) => {
	const addFile = useAction(api.private.files.addFile);
	const [uploadError, setUploadError] = useState<string | null>(null);
	const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
	const [isUploading, setIsUploading] = useState(false);
	const [uploadForm, setUploadForm] = useState({
		category: "",
		filename: "",
		isPublic: false,
	});

	const handleFileDrop = (acceptedFiles: File[]) => {
		const file = acceptedFiles[0];
		if (file) {
			setUploadedFiles([file]);
			if (!uploadForm.filename) {
				setUploadForm((prev) => ({
					...prev,
					filename: file.name,
				}));
			}
		}
	};

	const handleUpload = async () => {
		setIsUploading(true);
		setUploadError(null);
		try {
			const blob = uploadedFiles[0];
			if (!blob) {
				setIsUploading(false);
				return;
			}

			const filename = uploadForm.filename || blob.name;

			await addFile({
				bytes: await blob.arrayBuffer(),
				filename,
				mimeType: blob.type || "",
				category: uploadForm.category,
				isPublic: uploadForm.isPublic,
			});

			onFileUploaded?.();
			handleCancel();
		} catch (error) {
			console.error(error);
			setUploadError(error instanceof Error ? error.message : "Upload failed");
		} finally {
			setIsUploading(false);
		}
	};

	const handleCancel = () => {
		onOpenChange(false);
		setUploadedFiles([]);
		setUploadForm({
			category: "",
			filename: "",
			isPublic: false,
		});
	};

	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-lg">
						<span className="flex size-8 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted">
							<CloudUpload className="size-4" />
						</span>
						Upload files
					</DialogTitle>
					<DialogDescription>
						Add documents to your knowledge base for search and retrieval.
					</DialogDescription>
				</DialogHeader>
				<div className="space-y-5 py-2">
					<div className="space-y-2">
						<Label className="flex items-center gap-2" htmlFor="category">
							<Tag className="size-4 text-ink-subtle" />
							Category
						</Label>
						<Input
							className="h-10"
							id="category"
							onChange={(e) =>
								setUploadForm((prev) => ({
									...prev,
									category: e.target.value,
								}))
							}
							placeholder="e.g., Documentation, Support, Product"
							type="text"
							value={uploadForm.category}
						/>
					</div>
					<div className="space-y-2">
						<Label className="flex items-center gap-2" htmlFor="filename">
							<FileText className="size-4 text-ink-subtle" />
							Filename
							<span className="text-xs font-normal text-ink-subtle">
								Optional
							</span>
						</Label>
						<Input
							className="h-10"
							id="filename"
							onChange={(e) =>
								setUploadForm((prev) => ({
									...prev,
									filename: e.target.value,
								}))
							}
							placeholder="Override default filename"
							type="text"
							value={uploadForm.filename}
						/>
					</div>
					<div className="flex items-center justify-between gap-4 rounded-lg border border-hairline bg-surface-2 p-4">
						<div className="space-y-1">
							<Label htmlFor="is-public">Publicly searchable</Label>
							<p className="text-xs text-ink-subtle">
								Allow the public widget to search this document.
							</p>
						</div>
						<Switch
							checked={uploadForm.isPublic}
							id="is-public"
							onCheckedChange={(checked) =>
								setUploadForm((prev) => ({ ...prev, isPublic: checked }))
							}
						/>
					</div>
					<div className="overflow-hidden rounded-lg border border-dashed border-hairline-strong bg-surface-1">
						<Dropzone
							accept={{
								"application/pdf": [".pdf"],
								"text/csv": [".csv"],
								"text/plain": [".txt"],
								"application/vnd.openxmlformats-officedocument.wordprocessingml.document":
									[".docx"],
								"image/jpeg": [".jpg", ".jpeg"],
								"image/png": [".png"],
								"image/webp": [".webp"],
								"image/gif": [".gif"],
							}}
							className="border-0 bg-transparent hover:bg-surface-2"
							disabled={isUploading}
							maxFiles={1}
							onDrop={handleFileDrop}
							src={uploadedFiles}
						>
							<DropzoneEmptyState />
							<DropzoneContent />
						</Dropzone>
					</div>
				</div>
				{uploadError && (
					<p className="text-right text-sm text-destructive" role="alert">
						{uploadError}
					</p>
				)}
				<DialogFooter className="gap-2">
					<Button
						className="h-10"
						disabled={isUploading}
						onClick={handleCancel}
						variant="outline"
					>
						Cancel
					</Button>
					<Button
						className="h-10"
						disabled={
							uploadedFiles.length === 0 || isUploading || !uploadForm.category
						}
						onClick={handleUpload}
					>
						{isUploading ? "Uploading" : "Upload file"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
