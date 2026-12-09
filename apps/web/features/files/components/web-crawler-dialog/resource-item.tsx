"use client";

import type { Id } from "@workspace/backend/types";
import { Badge, Checkbox, cn } from "@workspace/ui";
import {
	CheckCircleIcon,
	FileIcon,
	FileTextIcon,
	ImageIcon,
} from "lucide-react";

interface Resource {
	_id: Id<"crawlResults">;
	url: string;
	type: "text" | "image" | "pdf";
	title: string;
	description?: string;
	size?: number;
	addedToKnowledgeBase: boolean;
}

interface ResourceItemProps {
	resource: Resource;
	isSelected: boolean;
	onToggle: () => void;
}

const getResourceIcon = (type: string) => {
	switch (type) {
		case "image":
			return <ImageIcon className="size-4" />;
		case "pdf":
			return <FileIcon className="size-4" />;
		case "text":
			return <FileTextIcon className="size-4" />;
		default:
			return <FileIcon className="size-4" />;
	}
};

const formatFileSize = (bytes?: number) => {
	if (!bytes) return "Unknown";
	if (bytes === 0) return "0 B";
	const k = 1024;
	const sizes = ["B", "KB", "MB", "GB"];
	const i = Math.floor(Math.log(bytes) / Math.log(k));
	return `${Number.parseFloat((bytes / k ** i).toFixed(1))} ${sizes[i]}`;
};

export const ResourceItem = ({
	resource,
	isSelected,
	onToggle,
}: ResourceItemProps) => {
	return (
		// biome-ignore lint/a11y/useSemanticElements: the row is a convenience click target that contains its own checkbox control, so it cannot be a <button>
		<div
			role="button"
			aria-pressed={isSelected}
			tabIndex={0}
			className={cn(
				"flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
				isSelected
					? "border-primary bg-primary/5"
					: "border-hairline bg-surface-1 hover:bg-surface-2",
			)}
			onClick={onToggle}
			onKeyDown={(e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					onToggle();
				}
			}}
		>
			<Checkbox
				checked={isSelected}
				onCheckedChange={onToggle}
				onClick={(e) => e.stopPropagation()}
				className="mt-1"
			/>
			<div className="min-w-0 flex-1">
				<div className="mb-1 flex items-start gap-2">
					<span className="mt-0.5 text-ink-subtle">
						{getResourceIcon(resource.type)}
					</span>
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-medium text-foreground">
							{resource.title}
						</p>
						{resource.description && (
							<p className="mt-0.5 line-clamp-1 text-xs text-ink-subtle">
								{resource.description}
							</p>
						)}
					</div>
					<Badge className="uppercase" variant="outline">
						{resource.type}
					</Badge>
				</div>
				<p className="truncate font-mono text-xs text-ink-subtle">
					{resource.url}
				</p>
				{resource.size && (
					<p className="mt-1 text-xs tabular-nums text-ink-subtle">
						Size: {formatFileSize(resource.size)}
					</p>
				)}
				{resource.addedToKnowledgeBase && (
					<div className="mt-2 flex items-center gap-1 text-success">
						<CheckCircleIcon className="size-3" />
						<span className="text-xs">Already in knowledge base</span>
					</div>
				)}
			</div>
		</div>
	);
};
