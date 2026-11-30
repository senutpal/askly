import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import type { ActionCtx, MutationCtx } from "../_generated/server";
import { embeddingSignature } from "../lib/aiProviders";
import { ErrorCodes } from "../lib/errors";
import { consumeRateLimit, RATE_LIMITS } from "../lib/rateLimit";
import { MAX_RESOURCES_PER_JOB } from "../lib/webCrawler";
import { createOrganizationRAG } from "../system/ai/rag";
import { importResource, requireOrgId } from "./webCrawlSupport";
import type {
	AddSelectedResourcesArgs,
	AddSelectedResourcesResult,
	AddSingleResourceArgs,
	BatchImportResult,
	JobIdArgs,
	ResourceImportResult,
} from "./webCrawlValidators";

export async function startImportHandler(
	ctx: MutationCtx,
	args: JobIdArgs,
): Promise<null> {
	const orgId = await requireOrgId(ctx);
	const job = await ctx.db.get(args.jobId);
	if (!job || job.organizationId !== orgId) {
		throw new ConvexError({
			code: ErrorCodes.NOT_FOUND,
			message: "Job not found",
		});
	}
	await consumeRateLimit(
		ctx,
		`crawl:import:org:${orgId}`,
		RATE_LIMITS.crawlImportPerOrganization,
	);
	return null;
}

export async function addSingleResourceHandler(
	ctx: ActionCtx,
	args: AddSingleResourceArgs,
): Promise<ResourceImportResult> {
	const orgId = await requireOrgId(ctx);

	const job = await ctx.runQuery(internal.private.webCrawl.getJobDocument, {
		jobId: args.jobId,
	});
	if (!job || job.organizationId !== orgId) {
		throw new ConvexError({
			code: ErrorCodes.NOT_FOUND,
			message: "Job not found",
		});
	}

	const {
		rag: orgRag,
		namespace,
		embedding,
	} = await createOrganizationRAG(ctx, orgId);
	const signature = embeddingSignature(embedding);

	try {
		return await importResource(
			ctx,
			orgId,
			args.jobId,
			args.resourceId,
			orgRag,
			namespace,
			signature,
		);
	} catch (error) {
		const resource = await ctx.runQuery(internal.private.webCrawl.getResource, {
			resourceId: args.resourceId,
		});
		return {
			resourceId: args.resourceId,
			success: false,
			error: error instanceof Error ? error.message : "Unknown error",
			url: resource && resource.jobId === args.jobId ? resource.url : "",
			title: resource && resource.jobId === args.jobId ? resource.title : "",
		};
	}
}

export async function addSelectedResourcesHandler(
	ctx: ActionCtx,
	args: AddSelectedResourcesArgs,
): Promise<AddSelectedResourcesResult> {
	const orgId = await requireOrgId(ctx);

	if (args.selectedResourceIds.length === 0) {
		return { results: [], successful: 0, failed: 0 };
	}
	if (args.selectedResourceIds.length > MAX_RESOURCES_PER_JOB) {
		throw new ConvexError({
			code: ErrorCodes.BAD_REQUEST,
			message: `Select at most ${MAX_RESOURCES_PER_JOB} resources at a time`,
		});
	}

	const job = await ctx.runQuery(internal.private.webCrawl.getJobDocument, {
		jobId: args.jobId,
	});
	if (!job || job.organizationId !== orgId) {
		throw new ConvexError({
			code: ErrorCodes.NOT_FOUND,
			message: "Job not found",
		});
	}

	await ctx.runMutation(internal.system.rateLimit.consumeMany, {
		buckets: [
			{
				key: `crawl:import:org:${orgId}`,
				...RATE_LIMITS.crawlImportPerOrganization,
			},
		],
	});

	const {
		rag: orgRag,
		namespace,
		embedding,
	} = await createOrganizationRAG(ctx, orgId);
	const signature = embeddingSignature(embedding);

	const results: BatchImportResult[] = [];

	for (const resourceId of args.selectedResourceIds) {
		try {
			const res = await importResource(
				ctx,
				orgId,
				args.jobId,
				resourceId,
				orgRag,
				namespace,
				signature,
			);
			results.push({
				resourceId: res.resourceId,
				success: res.success,
				entryId: res.entryId,
				error: res.error,
			});
		} catch (error) {
			results.push({
				resourceId,
				success: false,
				error: error instanceof Error ? error.message : "Unknown error",
			});
		}
	}

	return {
		results,
		successful: results.filter((r) => r.success).length,
		failed: results.filter((r) => !r.success).length,
	};
}
