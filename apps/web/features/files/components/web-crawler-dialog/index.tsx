"use client";

import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@workspace/ui";
import { CheckCircleIcon, GlobeIcon } from "lucide-react";

import { CompleteStep } from "./complete-step";
import { CrawlInputStep } from "./crawl-input-step";
import { CrawlProgressStep } from "./crawl-progress-step";
import { ImportProgressStep } from "./import-progress-step";
import { ResultsSelectionStep } from "./results-selection-step";
import { useWebCrawler } from "./use-web-crawler";
import {
	getDialogDescription,
	getDialogTitle,
	MAX_IMPORT_RESOURCES,
	type WebCrawlerDialogProps,
} from "./web-crawler-utils";

export const WebCrawlerDialog = ({
	open,
	onOpenChange,
}: WebCrawlerDialogProps) => {
	const {
		step,
		url,
		maxDepth,
		includeImages,
		includePdfs,
		includeText,
		crawlError,
		isCancelling,
		job,
		results,
		selectedResourceIds,
		importProgress,
		importFailures,
		setUrl,
		setMaxDepth,
		setIncludeImages,
		setIncludePdfs,
		setIncludeText,
		handleStartCrawl,
		handleCancelCrawl,
		handleImport,
		handleClose,
		toggleResource,
		toggleSelectAll,
		selectByType,
	} = useWebCrawler({ open, onOpenChange });

	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent className="w-full bg-background/80 dark:bg-zinc-800 backdrop-blur-xl sm:rounded-3xl max-w-3xl sm:min-w-2xl md:min-w-3xl">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<GlobeIcon className="size-5" />
						{getDialogTitle(step)}
					</DialogTitle>
					<DialogDescription>
						{getDialogDescription(step, importProgress)}
					</DialogDescription>
				</DialogHeader>

				{crawlError && step !== "input" && (
					<p
						role="alert"
						className="rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
					>
						{crawlError}
					</p>
				)}

				{step === "input" && (
					<CrawlInputStep
						url={url}
						maxDepth={maxDepth}
						includeImages={includeImages}
						includePdfs={includePdfs}
						includeText={includeText}
						crawlError={crawlError}
						onUrlChange={setUrl}
						onMaxDepthChange={setMaxDepth}
						onIncludeImagesChange={setIncludeImages}
						onIncludePdfsChange={setIncludePdfs}
						onIncludeTextChange={setIncludeText}
						onSubmit={handleStartCrawl}
					/>
				)}

				{step === "crawling" && (
					<CrawlProgressStep
						pagesVisited={job?.pagesVisited}
						resourcesFound={job?.resourcesFound}
						onCancel={handleCancelCrawl}
						isCancelling={isCancelling}
					/>
				)}

				{step === "results" && (
					<ResultsSelectionStep
						results={results.results}
						selectedResourceIds={selectedResourceIds}
						totalCount={job?.resourcesFound}
						importLimit={MAX_IMPORT_RESOURCES}
						canLoadMore={results.status === "CanLoadMore"}
						isLoading={
							results.status === "LoadingFirstPage" ||
							results.status === "LoadingMore"
						}
						onLoadMore={() => results.loadMore(50)}
						onToggleResource={toggleResource}
						onToggleSelectAll={toggleSelectAll}
						onSelectByType={selectByType}
					/>
				)}

				{step === "importing" && (
					<ImportProgressStep
						current={importProgress.current}
						total={importProgress.total}
					/>
				)}

				{step === "complete" && (
					<CompleteStep
						successful={importProgress.successful}
						failed={importProgress.failed}
						failures={importFailures}
					/>
				)}

				<DialogFooter>
					{step === "input" && (
						<>
							<Button onClick={handleClose} variant="outline">
								Cancel
							</Button>
							<Button
								onClick={handleStartCrawl}
								disabled={!url || url.trim() === ""}
							>
								<GlobeIcon className="size-4 mr-2" />
								Start Crawling
							</Button>
						</>
					)}

					{step === "results" && (
						<>
							<Button onClick={handleClose} variant="outline">
								Cancel
							</Button>
							<Button
								onClick={handleImport}
								disabled={
									selectedResourceIds.size === 0 ||
									selectedResourceIds.size > MAX_IMPORT_RESOURCES
								}
							>
								Import {selectedResourceIds.size} Resource
								{selectedResourceIds.size !== 1 && "s"}
							</Button>
						</>
					)}

					{step === "complete" && (
						<Button onClick={handleClose}>
							<CheckCircleIcon className="size-4 mr-2" />
							Done
						</Button>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
