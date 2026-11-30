import CryptoJS from "crypto-js";
import { parseHTML } from "linkedom";
import { assertPublicUrl } from "./webCrawlerFetch";
import { type CrawledResource, MAX_STORED_TEXT_CHARS } from "./webCrawlerTypes";

export function decodeBody(data: Uint8Array, contentType: string): string {
	const headerCharset = /charset=([^;]+)/i
		.exec(contentType)?.[1]
		?.trim()
		.replace(/["']/g, "");

	let charset = headerCharset;
	if (!charset) {
		const head = new TextDecoder("utf-8").decode(data.subarray(0, 2048));
		charset = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
	}

	try {
		return new TextDecoder(charset || "utf-8").decode(data);
	} catch {
		return new TextDecoder("utf-8").decode(data);
	}
}

export function extractResourcesFromHtml(
	html: string,
	pageUrl: string,
	opts: {
		includeImages: boolean;
		includePdfs: boolean;
		includeText: boolean;
		baseUrl: string;
	},
): CrawledResource[] {
	const resources: CrawledResource[] = [];
	const { document } = parseHTML(html);
	if (opts.includeText) {
		const title =
			document.querySelector("title")?.textContent?.trim() || "Untitled Page";
		const content = extractText(document);
		if (content.length > 50) {
			const storedText = content.slice(0, MAX_STORED_TEXT_CHARS);
			const contentHash = hashString(storedText);
			resources.push({
				url: pageUrl,
				type: "text",
				title,
				contentHash,
				sourceUrl: pageUrl,
				text: storedText,
			});
		}
	}

	if (opts.includeImages) {
		for (const img of Array.from(document.querySelectorAll("img[src]"))) {
			const src = img.getAttribute("src");
			if (!src || src.startsWith("data:") || src.endsWith(".svg")) {
				continue;
			}

			let imageUrl: string;
			try {
				imageUrl = new URL(src, pageUrl).href;
				assertPublicUrl(imageUrl);
			} catch {
				continue;
			}
			const contentHash = hashString(imageUrl);
			resources.push({
				url: imageUrl,
				type: "image",
				title: getFilenameFromUrl(imageUrl),
				contentHash,
				sourceUrl: pageUrl,
			});
		}
	}

	if (opts.includePdfs) {
		for (const a of Array.from(document.querySelectorAll("a[href]"))) {
			const href = a.getAttribute("href");
			if (!href?.toLowerCase().includes(".pdf")) {
				continue;
			}

			let pdfUrl: string;
			try {
				pdfUrl = new URL(href, pageUrl).href;
				assertPublicUrl(pdfUrl);
			} catch {
				continue;
			}
			const contentHash = hashString(pdfUrl);
			resources.push({
				url: pdfUrl,
				type: "pdf",
				title: getFilenameFromUrl(pdfUrl),
				contentHash,
				sourceUrl: pageUrl,
			});
		}
	}
	return resources;
}

function extractText(doc: Document): string {
	const clone = doc.cloneNode(true) as Document;

	for (const el of Array.from(
		clone.querySelectorAll("script,style,nav,footer,header,aside,iframe"),
	)) {
		el.remove();
	}

	const body = clone.querySelector("body");
	const rawText = body?.textContent ?? "";
	const cleaned = rawText.replace(/\s+/g, " ").trim();
	return cleaned;
}

export function extractLinks(
	html: string,
	pageUrl: string,
	origin: string,
): string[] {
	const { document } = parseHTML(html);
	const links: string[] = [];
	for (const a of Array.from(document.querySelectorAll("a[href]"))) {
		const href = a.getAttribute("href");
		if (!href) continue;
		const link = safePublicLink(href, pageUrl, origin);
		if (link) links.push(link);
	}
	return links;
}

function safePublicLink(
	href: string,
	pageUrl: string,
	origin: string,
): string | null {
	try {
		const full = new URL(href, pageUrl);
		if (full.origin !== origin) return null;
		full.hash = "";
		assertPublicUrl(full.href);
		return full.href;
	} catch {
		return null;
	}
}

export function hashString(str: string): string {
	return CryptoJS.SHA256(str).toString(CryptoJS.enc.Hex);
}

export function normalizeUrl(url: string): string {
	const u = new URL(url);
	u.hash = "";
	if (u.pathname.endsWith("/") && u.pathname !== "/") {
		u.pathname = u.pathname.slice(0, -1);
	}
	return u.href;
}

export function getFilenameFromUrl(url: string): string {
	const path = new URL(url).pathname;
	return decodeURIComponent(path.split("/").pop() || "file");
}

export function deduplicateResources(
	arr: CrawledResource[],
): CrawledResource[] {
	const map = new Map<string, CrawledResource>();
	for (const r of arr) {
		if (!map.has(r.contentHash)) map.set(r.contentHash, r);
	}
	return [...map.values()];
}

export function delay(ms: number): Promise<void> {
	return new Promise((res) => setTimeout(res, ms));
}
