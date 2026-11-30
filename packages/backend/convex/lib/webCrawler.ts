import type { AxiosResponse } from "axios";
import type { ActionCtx } from "../_generated/server";
import {
	assertPublicUrl,
	fetchPublicUrl,
	fetchRobotsRules,
	isAllowedByRobots,
} from "./webCrawlerFetch";
import {
	decodeBody,
	deduplicateResources,
	delay,
	extractLinks,
	extractResourcesFromHtml,
	getFilenameFromUrl,
	hashString,
	normalizeUrl,
} from "./webCrawlerHtml";
import {
	CRAWL_TIMEOUT,
	CrawlCancelledError,
	type CrawlControl,
	type CrawledResource,
	type CrawlOptions,
	type CrawlResult,
	MAX_CRAWL_DEPTH,
	MAX_CRAWL_DURATION_MS,
	MAX_FILE_SIZE,
	MAX_PAGES_PER_CRAWL,
	MAX_QUEUED_URLS,
	MAX_RESOURCES_PER_JOB,
	REQUEST_DELAY,
} from "./webCrawlerTypes";

export * from "./webCrawlerFetch";
export * from "./webCrawlerHtml";
export * from "./webCrawlerTypes";

export async function crawlWebsite(
	options: CrawlOptions,
	ctx: ActionCtx,
	control?: CrawlControl,
): Promise<CrawlResult> {
	const { url, includeImages, includePdfs, includeText } = options;
	const maxDepth = Math.max(
		0,
		Math.min(MAX_CRAWL_DEPTH, Math.floor(options.maxDepth)),
	);

	assertPublicUrl(url);
	const baseUrl = new URL(url);
	const robots = await fetchRobotsRules(baseUrl.origin, ctx);

	if (!isAllowedByRobots(robots, `${baseUrl.pathname}${baseUrl.search}`)) {
		throw new Error("This site's robots.txt does not allow crawling this URL");
	}

	const resources: CrawledResource[] = [];
	const visitedUrls = new Set<string>();
	const urlsToVisit: { url: string; depth: number }[] = [
		{ url: baseUrl.href, depth: 0 },
	];
	const deadline = Date.now() + MAX_CRAWL_DURATION_MS;

	while (
		urlsToVisit.length &&
		visitedUrls.size < MAX_PAGES_PER_CRAWL &&
		resources.length < MAX_RESOURCES_PER_JOB &&
		Date.now() < deadline
	) {
		if (control?.isCancelled && (await control.isCancelled())) {
			throw new CrawlCancelledError();
		}

		const current = urlsToVisit.shift();
		if (!current || current.depth > maxDepth) continue;

		const normalized = normalizeUrl(current.url);
		if (visitedUrls.has(normalized)) continue;
		visitedUrls.add(normalized);

		const path = `${new URL(current.url).pathname}${new URL(current.url).search}`;
		if (!isAllowedByRobots(robots, path)) continue;

		if (visitedUrls.size > 1) await delay(REQUEST_DELAY);

		let response: AxiosResponse;
		try {
			response = await fetchPublicUrl(
				current.url,
				{
					timeout: CRAWL_TIMEOUT,
					responseType: "arraybuffer",
					maxContentLength: MAX_FILE_SIZE,
					headers: { "User-Agent": "AsklyBot/1.0 (+https://askly.app/bot)" },
				},
				ctx,
			);
		} catch {
			continue;
		}

		const contentType = String(response.headers["content-type"] || "");
		const data = new Uint8Array(response.data);
		const size = data.byteLength;

		if (contentType.includes("text/html")) {
			const html = decodeBody(data, contentType);
			const pageResources = extractResourcesFromHtml(html, current.url, {
				includeImages,
				includePdfs,
				includeText,
				baseUrl: baseUrl.origin,
			});
			resources.push(...pageResources);

			if (current.depth < maxDepth) {
				for (const link of extractLinks(html, current.url, baseUrl.origin)) {
					if (urlsToVisit.length >= MAX_QUEUED_URLS) break;
					if (!visitedUrls.has(normalizeUrl(link))) {
						urlsToVisit.push({ url: link, depth: current.depth + 1 });
					}
				}
			}
		} else if (contentType.includes("application/pdf") && includePdfs) {
			const hash = hashString(current.url);
			resources.push({
				url: current.url,
				type: "pdf",
				title: getFilenameFromUrl(current.url),
				contentHash: hash,
				sourceUrl: current.url,
				size,
			});
		} else if (contentType.startsWith("image/") && includeImages) {
			const hash = hashString(current.url);
			resources.push({
				url: current.url,
				type: "image",
				title: getFilenameFromUrl(current.url),
				contentHash: hash,
				sourceUrl: current.url,
				size,
			});
		}

		if (control?.onProgress && visitedUrls.size % 5 === 0) {
			await control.onProgress({
				pagesVisited: visitedUrls.size,
				resourcesFound: deduplicateResources(resources).length,
			});
		}
	}

	return {
		resources: deduplicateResources(resources),
		pagesVisited: visitedUrls.size,
	};
}
