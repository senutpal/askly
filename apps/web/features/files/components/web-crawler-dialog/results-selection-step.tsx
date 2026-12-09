"use client";

import type { Id } from "@workspace/backend/types";
import {
	Button,
	Input,
	ScrollArea,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@workspace/ui";
import { SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { ResourceItem } from "./resource-item";

type ResourceType = "text" | "image" | "pdf" | "all";

interface Resource {
	_id: Id<"crawlResults">;
	_creationTime: number;
	jobId: Id<"crawlJobs">;
	url: string;
	type: "text" | "image" | "pdf";
	title: string;
	description?: string;
	size?: number;
	contentHash: string;
	selected: boolean;
	addedToKnowledgeBase: boolean;
	sourceUrl: string;
	error?: string;
}

interface ResultsSelectionStepProps {
	results: Resource[];
	selectedResourceIds: Set<string>;
	totalCount?: number;
	importLimit?: number;
	canLoadMore?: boolean;
	isLoading?: boolean;
	onLoadMore?: () => void;
	onToggleResource: (resourceId: string) => void;
	onToggleSelectAll: (filteredResults: Resource[]) => void;
	onSelectByType: (type: "text" | "image" | "pdf") => void;
}

export const ResultsSelectionStep = ({
	results,
	selectedResourceIds,
	totalCount,
	importLimit,
	canLoadMore = false,
	isLoading = false,
	onLoadMore,
	onToggleResource,
	onToggleSelectAll,
	onSelectByType,
}: ResultsSelectionStepProps) => {
	const [searchQuery, setSearchQuery] = useState("");
	const [typeFilter, setTypeFilter] = useState<ResourceType>("all");

	const filteredResults = useMemo(() => {
		return results.filter((resource) => {
			const matchesType = typeFilter === "all" || resource.type === typeFilter;
			const matchesSearch =
				!searchQuery ||
				resource.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
				resource.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
				resource.description?.toLowerCase().includes(searchQuery.toLowerCase());

			return matchesType && matchesSearch;
		});
	}, [results, searchQuery, typeFilter]);

	const getTypeCounts = () => {
		return {
			text: results.filter((r) => r.type === "text").length,
			image: results.filter((r) => r.type === "image").length,
			pdf: results.filter((r) => r.type === "pdf").length,
		};
	};

	const typeCounts = getTypeCounts();

	return (
		<div className="space-y-4">
			<div className="flex items-center gap-2">
				<div className="relative flex-1">
					<SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
					<Input
						className="h-10 pl-9"
						placeholder="Search resources"
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
					/>
				</div>
				<Select
					value={typeFilter}
					onValueChange={(value) => setTypeFilter(value as ResourceType)}
				>
					<SelectTrigger className="h-10 w-[140px]">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All types</SelectItem>
						<SelectItem value="text">Text ({typeCounts.text})</SelectItem>
						<SelectItem value="image">Images ({typeCounts.image})</SelectItem>
						<SelectItem value="pdf">PDFs ({typeCounts.pdf})</SelectItem>
					</SelectContent>
				</Select>
			</div>

			<div className="flex items-center justify-between border-b border-hairline pb-3">
				<p className="text-sm font-medium tabular-nums text-foreground">
					Found {totalCount ?? results.length} resource
					{(totalCount ?? results.length) !== 1 && "s"}
					{searchQuery && ` (${filteredResults.length} matching)`}
				</p>
				<Button
					disabled={filteredResults.length === 0}
					onClick={() => onToggleSelectAll(filteredResults)}
					size="sm"
					variant="ghost"
				>
					{filteredResults.every((r) => selectedResourceIds.has(r._id))
						? "Deselect all"
						: "Select all"}
				</Button>
			</div>

			<ScrollArea className="max-h-64 max-w-[720px] overflow-y-auto rounded-lg border border-hairline bg-surface-1">
				<div className="space-y-2 p-3">
					{filteredResults.length === 0 ? (
						<div className="py-8 text-center text-sm text-ink-subtle">
							{isLoading
								? "Loading resources"
								: searchQuery
									? "No matching resources found"
									: "No resources found"}
						</div>
					) : (
						filteredResults.map((resource) => (
							<ResourceItem
								key={resource._id}
								resource={resource}
								isSelected={selectedResourceIds.has(resource._id)}
								onToggle={() => onToggleResource(resource._id)}
							/>
						))
					)}
				</div>
			</ScrollArea>

			{canLoadMore && onLoadMore && (
				<div className="flex justify-center">
					<Button
						variant="outline"
						size="sm"
						onClick={onLoadMore}
						disabled={isLoading}
					>
						{isLoading ? "Loading" : "Load more resources"}
					</Button>
				</div>
			)}

			<p className="text-xs tabular-nums text-ink-subtle">
				{selectedResourceIds.size} of {filteredResults.length} loaded selected
			</p>

			{importLimit !== undefined && selectedResourceIds.size > importLimit && (
				<p className="text-xs text-destructive">
					Select at most {importLimit} resources per import.
				</p>
			)}

			<div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
				<span className="text-xs text-ink-subtle">Quick select</span>
				<Button
					variant="outline"
					size="sm"
					onClick={() => onSelectByType("text")}
				>
					All text
				</Button>
				<Button
					variant="outline"
					size="sm"
					onClick={() => onSelectByType("image")}
				>
					All images
				</Button>
				<Button
					variant="outline"
					size="sm"
					onClick={() => onSelectByType("pdf")}
				>
					All PDFs
				</Button>
			</div>
		</div>
	);
};
