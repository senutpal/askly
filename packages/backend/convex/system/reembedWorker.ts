import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction, internalMutation } from "../_generated/server";
import { embeddingSignature } from "../lib/aiProviders";
import {
	CHUNK_BATCH,
	ENTRY_BATCH,
	failureMessage,
	MAX_ATTEMPTS,
	MAX_RETRY_DELAY_MS,
	RETRY_BASE_MS,
} from "../lib/reembed";
import { createOrganizationRAG, createRagForEmbedding } from "./ai/rag";
import { resolveAiSettings } from "./ai/settings";

export const processReembed = internalAction({
	args: { jobId: v.id("reembedJobs") },
	returns: v.null(),
	handler: async (ctx, args) => {
		const job = await ctx.runQuery(internal.system.reembed.getJob, {
			jobId: args.jobId,
		});
		if (!job) return null;

		const settings = await ctx.runQuery(
			internal.system.ai.settings.getForOrganization,
			{ organizationId: job.organizationId },
		);
		if (
			embeddingSignature(resolveAiSettings(settings).embedding) !==
			job.targetSignature
		) {
			await ctx.runMutation(internal.system.reembed.cancelJob, {
				jobId: args.jobId,
			});
			return null;
		}

		const prepare = async () => {
			const source = createRagForEmbedding(job.organizationId, job.source);
			const target = await createOrganizationRAG(ctx, job.organizationId);
			const namespace = await source.rag.getNamespace(ctx, {
				namespace: source.namespace,
			});
			return { source, target, namespace };
		};

		let prepared: Awaited<ReturnType<typeof prepare>>;
		try {
			prepared = await prepare();
		} catch (error) {
			await ctx.runMutation(internal.system.reembedWorker.recordFailure, {
				jobId: args.jobId,
				error: failureMessage(error),
			});
			return null;
		}

		if (!prepared.namespace) {
			await ctx.runMutation(internal.system.reembed.finishJob, {
				jobId: args.jobId,
				organizationId: job.organizationId,
				targetSignature: job.targetSignature,
			});
			return null;
		}

		const page = await prepared.source.rag.list(ctx, {
			namespaceId: prepared.namespace.namespaceId,
			status: "ready",
			paginationOpts: { numItems: ENTRY_BATCH, cursor: job.cursor },
		});

		let processed = job.processed;
		let failed = job.failed;

		for (const entry of page.page) {
			try {
				const chunks: string[] = [];
				let cursor: string | null = null;

				while (true) {
					const result = await prepared.source.rag.listChunks(ctx, {
						entryId: entry.entryId,
						paginationOpts: { numItems: CHUNK_BATCH, cursor },
					});
					for (const chunk of result.page) {
						if (chunk.state === "ready") chunks.push(chunk.text);
					}
					if (result.isDone) break;
					cursor = result.continueCursor;
				}

				if (chunks.length === 0) {
					failed += 1;
					continue;
				}

				await prepared.target.rag.add(ctx, {
					namespace: prepared.target.namespace,
					key: entry.key,
					title: entry.title,
					metadata: entry.metadata,
					contentHash: entry.contentHash,
					chunks,
				});
				processed += 1;
			} catch {
				failed += 1;
			}
		}

		if (!page.isDone) {
			await ctx.runMutation(internal.system.reembedWorker.recordProgress, {
				jobId: args.jobId,
				cursor: page.continueCursor,
				processed,
				failed,
			});
			await ctx.scheduler.runAfter(
				0,
				internal.system.reembedWorker.processReembed,
				{ jobId: args.jobId },
			);
			return null;
		}

		await ctx.runMutation(internal.system.reembed.finishJob, {
			jobId: args.jobId,
			organizationId: job.organizationId,
			targetSignature: job.targetSignature,
		});
		return null;
	},
});

export const recordProgress = internalMutation({
	args: {
		jobId: v.id("reembedJobs"),
		cursor: v.string(),
		processed: v.number(),
		failed: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await ctx.db.patch(args.jobId, {
			cursor: args.cursor,
			processed: args.processed,
			failed: args.failed,
			attempts: 0,
			error: undefined,
		});
		return null;
	},
});

export const recordFailure = internalMutation({
	args: { jobId: v.id("reembedJobs"), error: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
		const job = await ctx.db.get(args.jobId);
		if (!job) return null;

		const attempts = job.attempts + 1;
		const delay = Math.min(attempts * RETRY_BASE_MS, MAX_RETRY_DELAY_MS);
		await ctx.db.patch(args.jobId, {
			attempts,
			nextRunAt: Date.now() + delay,
			error: args.error,
		});
		if (attempts < MAX_ATTEMPTS) {
			await ctx.scheduler.runAfter(
				delay,
				internal.system.reembedWorker.processReembed,
				{ jobId: args.jobId },
			);
		}
		return null;
	},
});
