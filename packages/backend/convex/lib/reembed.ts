import { ConvexError, v } from "convex/values";
import { embeddingConfigValidator } from "./validators";

export const SETTINGS_SCAN_LIMIT = 100;
export const ENTRY_BATCH = 5;
export const CHUNK_BATCH = 50;
export const RETRY_BASE_MS = 60_000;
export const MAX_RETRY_DELAY_MS = 15 * 60_000;
export const MAX_ATTEMPTS = 8;

export const reembedJobValidator = v.object({
	_id: v.id("reembedJobs"),
	_creationTime: v.number(),
	organizationId: v.string(),
	source: embeddingConfigValidator,
	targetSignature: v.string(),
	cursor: v.union(v.string(), v.null()),
	processed: v.number(),
	failed: v.number(),
	attempts: v.number(),
	nextRunAt: v.number(),
	error: v.optional(v.string()),
});

export const failureMessage = (error: unknown): string => {
	if (error instanceof ConvexError && typeof error.data === "string") {
		return error.data;
	}
	if (error instanceof Error) return error.message;
	return "Unknown re-embedding error";
};
