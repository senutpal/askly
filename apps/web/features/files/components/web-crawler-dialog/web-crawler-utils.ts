import { ConvexError } from "convex/values";

export type CrawlStep =
	| "input"
	| "crawling"
	| "results"
	| "importing"
	| "complete";

export type ImportProgress = {
	current: number;
	total: number;
	successful: number;
	failed: number;
};

export interface WebCrawlerDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export const MAX_IMPORT_RESOURCES = 100;

export function emptyImportProgress(): ImportProgress {
	return {
		current: 0,
		total: 0,
		successful: 0,
		failed: 0,
	};
}

export function getErrorMessage(error: unknown, fallback: string): string {
	if (error instanceof ConvexError) {
		const data = error.data;
		if (typeof data === "string") return data;
		if (
			data &&
			typeof data === "object" &&
			"message" in data &&
			typeof (data as { message?: unknown }).message === "string"
		) {
			return (data as { message: string }).message;
		}
	}
	return error instanceof Error ? error.message : fallback;
}

export function getDialogTitle(step: CrawlStep): string {
	switch (step) {
		case "complete":
			return "Import Complete";
		default:
			return "Crawl Website";
	}
}

export function getDialogDescription(
	step: CrawlStep,
	importProgress: ImportProgress,
): string {
	switch (step) {
		case "input":
			return "Extract content from websites to add to your knowledge base";
		case "crawling":
			return "Discovering resources on the website...";
		case "results":
			return "Select resources to import";
		case "importing":
			return "Importing selected resources...";
		case "complete":
			if (importProgress.failed > 0 && importProgress.successful === 0) {
				return "Import failed";
			}
			if (importProgress.failed > 0) {
				return "Import completed with errors";
			}
			return "Resources imported successfully";
		default:
			return "";
	}
}
