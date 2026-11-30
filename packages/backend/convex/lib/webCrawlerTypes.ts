export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const CRAWL_TIMEOUT = 30000;
export const REQUEST_DELAY = 500;
export const MAX_RESOURCES_PER_JOB = 100;
export const MAX_PAGES_PER_CRAWL = 200;
export const MAX_CRAWL_DEPTH = 3;
export const MAX_QUEUED_URLS = 2_000;
export const MAX_STORED_TEXT_CHARS = 200_000;
export const MAX_REDIRECTS = 5;
export const MAX_CRAWL_DURATION_MS = 8 * 60 * 1000;

export class CrawlCancelledError extends Error {
	constructor() {
		super("Crawl cancelled");
		this.name = "CrawlCancelledError";
	}
}

export type CrawlControl = {
	isCancelled?: () => Promise<boolean>;
	onProgress?: (progress: {
		pagesVisited: number;
		resourcesFound: number;
	}) => Promise<void>;
};

export type CrawlOptions = {
	url: string;
	maxDepth: number;
	includeImages: boolean;
	includePdfs: boolean;
	includeText: boolean;
};

export type CrawledResource = {
	url: string;
	type: "text" | "image" | "pdf";
	title: string;
	description?: string;
	size?: number;
	sourceUrl: string;
	contentHash: string;
	text?: string;
};

export type CrawlResult = {
	resources: CrawledResource[];
	pagesVisited: number;
	error?: string;
};

export type RobotsRules = { allow: string[]; disallow: string[] };
