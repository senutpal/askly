"use client";

import {
	Button,
	cn,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@workspace/ui";
import {
	CheckCircleIcon,
	CheckIcon,
	ChevronRightIcon,
	GlobeIcon,
} from "lucide-react";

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

const steps = [
	{ id: "input", label: "Source" },
	{ id: "crawling", label: "Crawl" },
	{ id: "results", label: "Select" },
	{ id: "importing", label: "Import" },
	{ id: "complete", label: "Done" },
] as const;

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

	const stepIndex = steps.findIndex((item) => item.id === step);

	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent className="w-full sm:max-w-3xl">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-lg">
						<span className="flex size-8 items-center justify-center rounded-md border border-hairline bg-surface-2 text-ink-muted">
							<GlobeIcon className="size-4" />
						</span>
						{getDialogTitle(step)}
					</DialogTitle>
					<DialogDescription>
						{getDialogDescription(step, importProgress)}
					</DialogDescription>
				</DialogHeader>

				<ol
					aria-label="Progress"
					className="flex flex-wrap items-center gap-1.5 text-xs text-ink-subtle"
				>
					{steps.map((item, index) => {
						const isDone = index < stepIndex;
						const isCurrent = index === stepIndex;
						return (
							<li className="flex items-center gap-1.5" key={item.id}>
								{index > 0 && (
									<ChevronRightIcon className="size-3 text-ink-tertiary" />
								)}
								<span
									aria-current={isCurrent ? "step" : undefined}
									className={cn(
										"flex items-center gap-1.5",
										isCurrent && "font-medium text-foreground",
									)}
								>
									<span
										className={cn(
											"flex size-4 items-center justify-center rounded-full border text-[10px] tabular-nums",
											isDone
												? "border-primary bg-primary text-primary-foreground"
												: isCurrent
													? "border-primary text-primary"
													: "border-hairline-strong text-ink-tertiary",
										)}
									>
										{isDone ? <CheckIcon className="size-2.5" /> : index + 1}
									</span>
									{item.label}
								</span>
							</li>
						);
					})}
				</ol>

				{crawlError && step !== "input" && (
					<p
						className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
						role="alert"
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

				<DialogFooter className="gap-2 border-t border-hairline pt-4">
					{step === "input" && (
						<>
							<Button onClick={handleClose} variant="outline">
								Cancel
							</Button>
							<Button
								onClick={handleStartCrawl}
								disabled={!url || url.trim() === ""}
							>
								<GlobeIcon className="mr-2 size-4" />
								Start crawling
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
								Import {selectedResourceIds.size} resource
								{selectedResourceIds.size !== 1 && "s"}
							</Button>
						</>
					)}

					{step === "complete" && (
						<Button onClick={handleClose}>
							<CheckCircleIcon className="mr-2 size-4" />
							Done
						</Button>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
