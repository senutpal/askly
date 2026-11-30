"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { useAction, useMutation, usePaginatedQuery } from "convex/react";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { useEffect, useRef, useState } from "react";

import type { ImportFailure } from "./complete-step";
import { importResources } from "./web-crawler-import";
import {
	type CrawlStep,
	emptyImportProgress,
	getErrorMessage,
	type ImportProgress,
	type WebCrawlerDialogProps,
} from "./web-crawler-utils";

export function useWebCrawler({ open, onOpenChange }: WebCrawlerDialogProps) {
	const startCrawl = useAction(api.private.webCrawl.startCrawl);
	const startImport = useMutation(api.private.webCrawl.startImport);
	const addSingleResource = useAction(api.private.webCrawl.addSingleResource);
	const cancelCrawl = useMutation(api.private.webCrawl.cancelCrawl);

	const autoCloseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);
	const resetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const [step, setStep] = useState<CrawlStep>("input");
	const [url, setUrl] = useState("");
	const [maxDepth, setMaxDepth] = useState("1");
	const [includeImages, setIncludeImages] = useState(true);
	const [includePdfs, setIncludePdfs] = useState(true);
	const [includeText, setIncludeText] = useState(true);
	const [crawlError, setCrawlError] = useState<string | null>(null);
	const [isCancelling, setIsCancelling] = useState(false);
	const [autoSelected, setAutoSelected] = useState(false);

	const [jobId, setJobId] = useState<Id<"crawlJobs"> | null>(null);

	const [selectedResourceIds, setSelectedResourceIds] = useState<Set<string>>(
		new Set(),
	);

	const [importProgress, setImportProgress] =
		useState<ImportProgress>(emptyImportProgress);
	const [importFailures, setImportFailures] = useState<ImportFailure[]>([]);

	useEffect(() => {
		if (open) {
			if (autoCloseTimeoutRef.current) {
				clearTimeout(autoCloseTimeoutRef.current);
				autoCloseTimeoutRef.current = null;
			}
			if (resetTimeoutRef.current) {
				clearTimeout(resetTimeoutRef.current);
				resetTimeoutRef.current = null;
			}
		}
		return () => {
			if (autoCloseTimeoutRef.current) {
				clearTimeout(autoCloseTimeoutRef.current);
			}
			if (resetTimeoutRef.current) {
				clearTimeout(resetTimeoutRef.current);
			}
		};
	}, [open]);

	const job = useQuery(api.private.webCrawl.getJob, jobId ? { jobId } : "skip");

	const results = usePaginatedQuery(
		api.private.webCrawl.getResults,
		jobId ? { jobId } : "skip",
		{ initialNumItems: 50 },
	);

	useEffect(() => {
		if (step !== "crawling") return;

		if (job?.status === "completed") {
			setStep("results");
			return;
		}

		if (job?.status === "failed") {
			setCrawlError(job.error || "Crawl failed");
			setStep("input");
			return;
		}

		if (job?.status === "cancelled") {
			setCrawlError("Crawl cancelled");
			setStep("input");
		}
	}, [step, job?.status, job?.error]);

	useEffect(() => {
		if (step !== "results" || autoSelected) return;
		if (results.status === "LoadingFirstPage") return;

		setAutoSelected(true);
		const total = job?.resourcesFound ?? results.results.length;
		if (total > 0 && total <= 50) {
			setSelectedResourceIds(new Set(results.results.map((r) => r._id)));
		}
	}, [
		step,
		autoSelected,
		results.status,
		results.results,
		job?.resourcesFound,
	]);

	const handleStartCrawl = async () => {
		setCrawlError(null);
		setAutoSelected(false);
		setSelectedResourceIds(new Set());

		try {
			new URL(url);
		} catch {
			setCrawlError("Please enter a valid URL");
			return;
		}

		setStep("crawling");

		try {
			const result = await startCrawl({
				url: url.trim(),
				maxDepth: parseInt(maxDepth, 10),
				options: {
					includeImages,
					includePdfs,
					includeText,
				},
			});

			setJobId(result.jobId);
		} catch (error) {
			console.error(error);
			setCrawlError(getErrorMessage(error, "Failed to start crawl"));
			setStep("input");
		}
	};

	const handleCancelCrawl = async () => {
		if (!jobId) return;

		setIsCancelling(true);
		try {
			await cancelCrawl({ jobId });
		} catch (error) {
			console.error(error);
			setCrawlError(getErrorMessage(error, "Failed to cancel crawl"));
		} finally {
			setIsCancelling(false);
		}
	};

	const handleImport = async () => {
		if (selectedResourceIds.size === 0 || !jobId) return;

		try {
			await startImport({ jobId });
		} catch (error) {
			setCrawlError(getErrorMessage(error, "Failed to start import"));
			setStep("results");
			return;
		}

		setCrawlError(null);
		setImportFailures([]);
		setStep("importing");
		setImportProgress({
			current: 0,
			total: selectedResourceIds.size,
			successful: 0,
			failed: 0,
		});

		const ids = Array.from(selectedResourceIds) as Id<"crawlResults">[];
		const { failures, failed } = await importResources({
			ids,
			resources: results.results,
			jobId,
			addSingleResource,
			onProgress: setImportProgress,
		});

		setImportFailures(failures);
		setStep("complete");
		if (failed === 0) {
			autoCloseTimeoutRef.current = setTimeout(() => {
				handleClose();
			}, 2000);
		}
	};

	const handleClose = () => {
		if (autoCloseTimeoutRef.current) {
			clearTimeout(autoCloseTimeoutRef.current);
			autoCloseTimeoutRef.current = null;
		}
		if (resetTimeoutRef.current) {
			clearTimeout(resetTimeoutRef.current);
		}
		onOpenChange(false);
		resetTimeoutRef.current = setTimeout(() => {
			setStep("input");
			setUrl("");
			setMaxDepth("1");
			setIncludeImages(true);
			setIncludePdfs(true);
			setIncludeText(true);
			setCrawlError(null);
			setIsCancelling(false);
			setAutoSelected(false);
			setJobId(null);
			setSelectedResourceIds(new Set());
			setImportProgress(emptyImportProgress());
			setImportFailures([]);
		}, 1000);
	};

	const toggleResource = (resourceId: string) => {
		const newSelected = new Set(selectedResourceIds);
		if (newSelected.has(resourceId)) {
			newSelected.delete(resourceId);
		} else {
			newSelected.add(resourceId);
		}
		setSelectedResourceIds(newSelected);
	};

	const toggleSelectAll = (filteredResults: Array<{ _id: string }> = []) => {
		const filteredIds = new Set(filteredResults.map((r) => r._id));
		const allFilteredSelected = filteredResults.every((r) =>
			selectedResourceIds.has(r._id),
		);

		if (allFilteredSelected) {
			setSelectedResourceIds((prev) => {
				const newSet = new Set(prev);
				for (const id of filteredIds) {
					newSet.delete(id);
				}
				return newSet;
			});
		} else {
			setSelectedResourceIds((prev) => {
				const newSet = new Set(prev);
				for (const id of filteredIds) {
					newSet.add(id);
				}
				return newSet;
			});
		}
	};

	const selectByType = (type: "text" | "image" | "pdf") => {
		const resourcesOfType = results.results.filter((r) => r.type === type);
		setSelectedResourceIds(new Set(resourcesOfType.map((r) => r._id)));
	};

	return {
		step,
		url,
		maxDepth,
		includeImages,
		includePdfs,
		includeText,
		crawlError,
		isCancelling,
		jobId,
		selectedResourceIds,
		importProgress,
		importFailures,
		job,
		results,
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
	};
}
