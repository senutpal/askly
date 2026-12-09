"use client";

import {
	Checkbox,
	Input,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@workspace/ui";
import { AlertCircleIcon } from "lucide-react";

interface CrawlInputStepProps {
	url: string;
	maxDepth: string;
	includeImages: boolean;
	includePdfs: boolean;
	includeText: boolean;
	crawlError: string | null;
	onUrlChange: (url: string) => void;
	onMaxDepthChange: (depth: string) => void;
	onIncludeImagesChange: (include: boolean) => void;
	onIncludePdfsChange: (include: boolean) => void;
	onIncludeTextChange: (include: boolean) => void;
	onSubmit: () => void;
}

export const CrawlInputStep = ({
	url,
	maxDepth,
	includeImages,
	includePdfs,
	includeText,
	crawlError,
	onUrlChange,
	onMaxDepthChange,
	onIncludeImagesChange,
	onIncludePdfsChange,
	onIncludeTextChange,
	onSubmit,
}: CrawlInputStepProps) => {
	return (
		<div className="space-y-5">
			<div className="space-y-2">
				<Label htmlFor="url">Website URL</Label>
				<Input
					className="h-10"
					id="url"
					placeholder="https://example.com"
					type="url"
					value={url}
					onChange={(e) => onUrlChange(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter") {
							onSubmit();
						}
					}}
				/>
				<p className="rounded-lg border border-hairline bg-surface-2 px-3 py-2.5 text-xs leading-relaxed text-ink-subtle">
					The crawler extracts static HTML. Client-rendered single-page apps
					(React, Vue, Angular without SSR) may yield minimal content.
				</p>
			</div>

			<div className="space-y-2">
				<Label htmlFor="maxDepth">Crawl depth</Label>
				<Select value={maxDepth} onValueChange={onMaxDepthChange}>
					<SelectTrigger className="h-10" id="maxDepth">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="0">Current page only</SelectItem>
						<SelectItem value="1">1 level deep</SelectItem>
						<SelectItem value="2">2 levels deep</SelectItem>
						<SelectItem value="3">3 levels deep</SelectItem>
					</SelectContent>
				</Select>
				<p className="text-xs text-ink-subtle">
					How many levels of links to follow from the starting page.
				</p>
			</div>

			<div className="space-y-2">
				<Label>Resources to extract</Label>
				<div className="divide-y divide-hairline rounded-lg border border-hairline bg-surface-1">
					<div className="flex items-center gap-3 px-3 py-2.5">
						<Checkbox
							id="includeText"
							checked={includeText}
							onCheckedChange={(checked) =>
								onIncludeTextChange(checked === true)
							}
						/>
						<label
							htmlFor="includeText"
							className="flex-1 cursor-pointer text-sm text-foreground"
						>
							Page content (text)
						</label>
					</div>
					<div className="flex items-center gap-3 px-3 py-2.5">
						<Checkbox
							id="includeImages"
							checked={includeImages}
							onCheckedChange={(checked) =>
								onIncludeImagesChange(checked === true)
							}
						/>
						<label
							htmlFor="includeImages"
							className="flex-1 cursor-pointer text-sm text-foreground"
						>
							Images
						</label>
					</div>
					<div className="flex items-center gap-3 px-3 py-2.5">
						<Checkbox
							id="includePdfs"
							checked={includePdfs}
							onCheckedChange={(checked) =>
								onIncludePdfsChange(checked === true)
							}
						/>
						<label
							htmlFor="includePdfs"
							className="flex-1 cursor-pointer text-sm text-foreground"
						>
							PDF documents
						</label>
					</div>
				</div>
			</div>

			{crawlError && (
				<div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
					<AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
					<p className="text-sm">{crawlError}</p>
				</div>
			)}
		</div>
	);
};
