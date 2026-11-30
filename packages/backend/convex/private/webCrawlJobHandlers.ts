import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { ErrorCodes } from "../lib/errors";
import { MAX_RESOURCES_PER_JOB } from "../lib/webCrawler";
import {
	type CrawlJob,
	type CrawlResultDoc,
	type CreateJobArgs,
	type JobIdArgs,
	type MarkAsAddedArgs,
	type ResourceIdArgs,
	type SaveResultsArgs,
	TERMINAL_STATUSES,
	type UpdateJobProgressArgs,
	type UpdateJobStatusArgs,
} from "./webCrawlValidators";

export async function createJobHandler(
	ctx: MutationCtx,
	args: CreateJobArgs,
): Promise<Id<"crawlJobs">> {
	const running = await ctx.db
		.query("crawlJobs")
		.withIndex("by_organization_and_status", (q) =>
			q.eq("organizationId", args.organizationId).eq("status", "crawling"),
		)
		.first();
	const queued = running
		? null
		: await ctx.db
				.query("crawlJobs")
				.withIndex("by_organization_and_status", (q) =>
					q.eq("organizationId", args.organizationId).eq("status", "pending"),
				)
				.first();

	if (running || queued) {
		throw new ConvexError({
			code: ErrorCodes.CONFLICT,
			message: "A crawl is already running. Wait for it to finish.",
		});
	}

	return await ctx.db.insert("crawlJobs", {
		organizationId: args.organizationId,
		url: args.url,
		status: "pending",
		maxDepth: args.maxDepth,
		options: args.options,
		startedAt: Date.now(),
		pagesVisited: 0,
		resourcesFound: 0,
	});
}

export async function updateJobStatusHandler(
	ctx: MutationCtx,
	args: UpdateJobStatusArgs,
): Promise<null> {
	const job = await ctx.db.get(args.jobId);
	if (!job) return null;

	if (job.status !== args.status && TERMINAL_STATUSES.has(job.status)) {
		return null;
	}

	const updates: {
		status: "pending" | "crawling" | "completed" | "failed" | "cancelled";
		completedAt?: number;
		error?: string;
		pagesVisited?: number;
		resourcesFound?: number;
	} = { status: args.status };

	if (
		args.status === "completed" ||
		args.status === "failed" ||
		args.status === "cancelled"
	) {
		updates.completedAt = job.completedAt ?? Date.now();
	}

	if (args.error !== undefined) {
		updates.error = args.error;
	}

	if (args.pagesVisited !== undefined) {
		updates.pagesVisited = args.pagesVisited;
	}

	if (args.resourcesFound !== undefined) {
		updates.resourcesFound = args.resourcesFound;
	}

	await ctx.db.patch(args.jobId, updates);
	return null;
}

export async function updateJobProgressHandler(
	ctx: MutationCtx,
	args: UpdateJobProgressArgs,
): Promise<null> {
	const job = await ctx.db.get(args.jobId);
	if (!job || job.status !== "crawling") return null;

	await ctx.db.patch(args.jobId, {
		pagesVisited: args.pagesVisited,
		resourcesFound: args.resourcesFound,
	});
	return null;
}

export async function saveResultsHandler(
	ctx: MutationCtx,
	args: SaveResultsArgs,
): Promise<number> {
	const job = await ctx.db.get(args.jobId);
	if (!job) return 0;

	if (job.status === "cancelled") return 0;

	let inserted = 0;
	for (const resource of args.resources.slice(0, MAX_RESOURCES_PER_JOB)) {
		await ctx.db.insert("crawlResults", {
			jobId: args.jobId,
			url: resource.url,
			type: resource.type,
			title: resource.title,
			description: resource.description,
			size: resource.size,
			contentHash: resource.contentHash,
			selected: true,
			addedToKnowledgeBase: false,
			sourceUrl: resource.sourceUrl,
			text: resource.text,
		});
		inserted += 1;
	}

	return inserted;
}

export async function getResourceHandler(
	ctx: QueryCtx,
	args: ResourceIdArgs,
): Promise<CrawlResultDoc | null> {
	return await ctx.db.get(args.resourceId);
}

export async function getJobDocumentHandler(
	ctx: QueryCtx,
	args: JobIdArgs,
): Promise<CrawlJob | null> {
	return await ctx.db.get(args.jobId);
}

export async function markAsAddedHandler(
	ctx: MutationCtx,
	args: MarkAsAddedArgs,
): Promise<null> {
	await ctx.db.patch(args.resourceId, {
		addedToKnowledgeBase: true,
		embeddingSignature: args.embeddingSignature,
	});
	return null;
}
