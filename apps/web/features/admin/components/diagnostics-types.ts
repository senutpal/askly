import type { api } from "@workspace/backend/api";
import type { FunctionReturnType } from "convex/server";

export type Diagnostics = FunctionReturnType<
	typeof api.private.diagnostics.overview
>;

export type CrawlStatus = keyof Diagnostics["crawl"]["counts"];

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

export const CRAWL_STATUS_ORDER: CrawlStatus[] = [
	"pending",
	"crawling",
	"completed",
	"failed",
	"cancelled",
];

export const CRAWL_STATUS_LABELS: Record<CrawlStatus, string> = {
	pending: "Queued",
	crawling: "Running",
	completed: "Completed",
	failed: "Failed",
	cancelled: "Cancelled",
};

export const toneVariant = (
	tone: "ok" | "warn" | "bad" | "muted",
): BadgeVariant => {
	if (tone === "ok") return "default";
	if (tone === "bad") return "destructive";
	if (tone === "warn") return "secondary";
	return "outline";
};

export const formatTime = (value: number | null): string =>
	value === null ? "never" : new Date(value).toLocaleString();

export const formatWindow = (windowMs: number): string => {
	if (windowMs < 3_600_000) return `${Math.round(windowMs / 60_000)}m`;
	if (windowMs < 86_400_000) return `${Math.round(windowMs / 3_600_000)}h`;
	return `${Math.round(windowMs / 86_400_000)}d`;
};
