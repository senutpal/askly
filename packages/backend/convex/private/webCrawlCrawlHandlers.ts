import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import type { ActionCtx, MutationCtx, QueryCtx } from "../_generated/server";
import { ErrorCodes } from "../lib/errors";
import { RATE_LIMITS } from "../lib/rateLimit";
import {
	assertPublicUrl,
	CrawlCancelledError,
	crawlWebsite,
	MAX_RESOURCES_PER_JOB,
} from "../lib/webCrawler";
import { clampDepth, requireOrgId } from "./webCrawlSupport";
import {
	type CrawlJob,
	type ExecuteCrawlArgs,
	type GetResultsArgs,
	type GetResultsResult,
	type JobIdArgs,
	MAX_URL_LENGTH,
	RESULTS_SAVE_BATCH,
	type StartCrawlArgs,
	type StartCrawlResult,
} from "./webCrawlValidators";

export async function startCrawlHandler(
	ctx: ActionCtx,
	args: StartCrawlArgs,
): Promise<StartCrawlResult> {
	const orgId = await requireOrgId(ctx);

	const url = args.url.trim();
	if (!url) {
		throw new ConvexError({
			code: ErrorCodes.BAD_REQUEST,
			message: "URL is required",
		});
	}
	if (url.length > MAX_URL_LENGTH) {
		throw new ConvexError({
			code: ErrorCodes.BAD_REQUEST,
			message: "URL is too long",
		});
	}

	assertPublicUrl(url);

	await ctx.runMutation(internal.system.rateLimit.consumeMany, {
		buckets: [
			{
				key: `crawl:start:org:${orgId}`,
				...RATE_LIMITS.crawlStartPerOrganization,
			},
		],
	});

	const maxDepth = clampDepth(args.maxDepth);

	const jobId = await ctx.runMutation(internal.private.webCrawl.createJob, {
		organizationId: orgId,
		url,
		maxDepth,
		options: args.options,
	});

	await ctx.scheduler.runAfter(0, internal.private.webCrawl.executeCrawl, {
		jobId,
		url,
		maxDepth,
		options: args.options,
	});

	return { jobId };
}

export async function executeCrawlHandler(
	ctx: ActionCtx,
	args: ExecuteCrawlArgs,
): Promise<null> {
	const { jobId, url, maxDepth, options } = args;

	const control = {
		isCancelled: async () => {
			const job = await ctx.runQuery(internal.private.webCrawl.getJobDocument, {
				jobId,
			});
			return job?.status === "cancelled";
		},
		onProgress: async ({
			pagesVisited,
			resourcesFound,
		}: {
			pagesVisited: number;
			resourcesFound: number;
		}) => {
			await ctx.runMutation(internal.private.webCrawl.updateJobProgress, {
				jobId,
				pagesVisited,
				resourcesFound,
			});
		},
	};

	try {
		await ctx.runMutation(internal.private.webCrawl.updateJobStatus, {
			jobId,
			status: "crawling",
		});

		const result = await crawlWebsite(
			{
				url,
				maxDepth,
				includeImages: options.includeImages,
				includePdfs: options.includePdfs,
				includeText: options.includeText,
			},
			ctx,
			control,
		);

		let inserted = 0;
		const toSave = result.resources.slice(0, MAX_RESOURCES_PER_JOB);
		for (let index = 0; index < toSave.length; index += RESULTS_SAVE_BATCH) {
			inserted += await ctx.runMutation(internal.private.webCrawl.saveResults, {
				jobId,
				resources: toSave.slice(index, index + RESULTS_SAVE_BATCH),
			});
		}

		await ctx.runMutation(internal.private.webCrawl.updateJobStatus, {
			jobId,
			status: "completed",
			pagesVisited: result.pagesVisited,
			resourcesFound: inserted,
		});
	} catch (error) {
		const cancelled = error instanceof CrawlCancelledError;
		await ctx.runMutation(internal.private.webCrawl.updateJobStatus, {
			jobId,
			status: cancelled ? "cancelled" : "failed",
			error: cancelled
				? undefined
				: error instanceof Error
					? error.message
					: "Unknown error",
		});
	}

	return null;
}

export async function getJobHandler(
	ctx: QueryCtx,
	args: JobIdArgs,
): Promise<CrawlJob> {
	const orgId = await requireOrgId(ctx);

	const job = await ctx.db.get(args.jobId);
	if (!job || job.organizationId !== orgId) {
		throw new ConvexError({
			code: ErrorCodes.NOT_FOUND,
			message: "Job not found",
		});
	}

	return job;
}

export async function cancelCrawlHandler(
	ctx: MutationCtx,
	args: JobIdArgs,
): Promise<{ cancelled: boolean }> {
	const orgId = await requireOrgId(ctx);

	const job = await ctx.db.get(args.jobId);
	if (!job || job.organizationId !== orgId) {
		throw new ConvexError({
			code: ErrorCodes.NOT_FOUND,
			message: "Job not found",
		});
	}

	if (job.status !== "pending" && job.status !== "crawling") {
		return { cancelled: false };
	}

	await ctx.db.patch(job._id, {
		status: "cancelled",
		completedAt: Date.now(),
	});

	return { cancelled: true };
}

export async function getResultsHandler(
	ctx: QueryCtx,
	args: GetResultsArgs,
): Promise<GetResultsResult> {
	const orgId = await requireOrgId(ctx);

	const job = await ctx.db.get(args.jobId);
	if (!job || job.organizationId !== orgId) {
		throw new ConvexError({
			code: ErrorCodes.NOT_FOUND,
			message: "Job not found",
		});
	}

	const { typeFilter, paginationOpts } = args;
	const result = await (typeFilter
		? ctx.db
				.query("crawlResults")
				.withIndex("by_job_and_type", (q) =>
					q.eq("jobId", args.jobId).eq("type", typeFilter),
				)
				.paginate(paginationOpts)
		: ctx.db
				.query("crawlResults")
				.withIndex("by_job_id", (q) => q.eq("jobId", args.jobId))
				.paginate(paginationOpts));

	return {
		page: result.page.map((row) => ({
			_id: row._id,
			_creationTime: row._creationTime,
			jobId: row.jobId,
			url: row.url,
			type: row.type,
			title: row.title,
			description: row.description,
			size: row.size,
			contentHash: row.contentHash,
			selected: row.selected,
			addedToKnowledgeBase: row.addedToKnowledgeBase,
			sourceUrl: row.sourceUrl,
			embeddingSignature: row.embeddingSignature,
			error: row.error,
		})),
		isDone: result.isDone,
		continueCursor: result.continueCursor,
	};
}
