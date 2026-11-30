import { paginationOptsValidator } from "convex/server";
import { type Infer, type ObjectType, v } from "convex/values";

export const RESULTS_SAVE_BATCH = 10;
export const MAX_URL_LENGTH = 2048;
export const TERMINAL_STATUSES = new Set(["completed", "failed", "cancelled"]);

export const crawlStatusValidator = v.union(
	v.literal("pending"),
	v.literal("crawling"),
	v.literal("completed"),
	v.literal("failed"),
	v.literal("cancelled"),
);

export const crawlResourceTypeValidator = v.union(
	v.literal("text"),
	v.literal("image"),
	v.literal("pdf"),
);

export const crawlOptionsValidator = v.object({
	includeImages: v.boolean(),
	includePdfs: v.boolean(),
	includeText: v.boolean(),
});

export type CrawlOptions = Infer<typeof crawlOptionsValidator>;

export const crawlJobValidator = v.object({
	_id: v.id("crawlJobs"),
	_creationTime: v.number(),
	organizationId: v.string(),
	url: v.string(),
	status: crawlStatusValidator,
	maxDepth: v.number(),
	options: crawlOptionsValidator,
	startedAt: v.number(),
	completedAt: v.optional(v.number()),
	error: v.optional(v.string()),
	pagesVisited: v.number(),
	resourcesFound: v.number(),
});

export type CrawlJob = Infer<typeof crawlJobValidator>;

const crawlResultFields = {
	jobId: v.id("crawlJobs"),
	url: v.string(),
	type: crawlResourceTypeValidator,
	title: v.string(),
	description: v.optional(v.string()),
	size: v.optional(v.number()),
	contentHash: v.string(),
	selected: v.boolean(),
	addedToKnowledgeBase: v.boolean(),
	sourceUrl: v.string(),
	embeddingSignature: v.optional(v.string()),
	error: v.optional(v.string()),
};

export const crawlResultValidator = v.object({
	_id: v.id("crawlResults"),
	_creationTime: v.number(),
	...crawlResultFields,
	text: v.optional(v.string()),
});

export type CrawlResultDoc = Infer<typeof crawlResultValidator>;

export const crawlResultPublicValidator = v.object({
	_id: v.id("crawlResults"),
	_creationTime: v.number(),
	...crawlResultFields,
});

export type CrawlResultPublic = Infer<typeof crawlResultPublicValidator>;

export const startCrawlArgs = {
	url: v.string(),
	maxDepth: v.number(),
	options: crawlOptionsValidator,
};
export type StartCrawlArgs = ObjectType<typeof startCrawlArgs>;
export const startCrawlReturns = v.object({ jobId: v.id("crawlJobs") });
export type StartCrawlResult = Infer<typeof startCrawlReturns>;

export const executeCrawlArgs = {
	jobId: v.id("crawlJobs"),
	url: v.string(),
	maxDepth: v.number(),
	options: crawlOptionsValidator,
};
export type ExecuteCrawlArgs = ObjectType<typeof executeCrawlArgs>;

export const jobIdArgs = { jobId: v.id("crawlJobs") };
export type JobIdArgs = ObjectType<typeof jobIdArgs>;

export const getResultsArgs = {
	jobId: v.id("crawlJobs"),
	typeFilter: v.optional(crawlResourceTypeValidator),
	paginationOpts: paginationOptsValidator,
};
export type GetResultsArgs = ObjectType<typeof getResultsArgs>;
export const getResultsReturns = v.object({
	page: v.array(crawlResultPublicValidator),
	isDone: v.boolean(),
	continueCursor: v.string(),
});
export type GetResultsResult = Infer<typeof getResultsReturns>;

export const resourceIdArgs = { resourceId: v.id("crawlResults") };
export type ResourceIdArgs = ObjectType<typeof resourceIdArgs>;

export const addSingleResourceArgs = {
	jobId: v.id("crawlJobs"),
	resourceId: v.id("crawlResults"),
};
export type AddSingleResourceArgs = ObjectType<typeof addSingleResourceArgs>;
export const resourceImportResultValidator = v.object({
	resourceId: v.id("crawlResults"),
	success: v.boolean(),
	entryId: v.optional(v.string()),
	error: v.optional(v.string()),
	url: v.string(),
	title: v.string(),
});
export type ResourceImportResult = Infer<typeof resourceImportResultValidator>;

export const addSelectedResourcesArgs = {
	jobId: v.id("crawlJobs"),
	selectedResourceIds: v.array(v.id("crawlResults")),
};
export type AddSelectedResourcesArgs = ObjectType<
	typeof addSelectedResourcesArgs
>;
export const batchImportResultValidator = v.object({
	resourceId: v.id("crawlResults"),
	success: v.boolean(),
	entryId: v.optional(v.string()),
	error: v.optional(v.string()),
});
export type BatchImportResult = Infer<typeof batchImportResultValidator>;
export const addSelectedResourcesReturns = v.object({
	results: v.array(batchImportResultValidator),
	successful: v.number(),
	failed: v.number(),
});
export type AddSelectedResourcesResult = Infer<
	typeof addSelectedResourcesReturns
>;

export const createJobArgs = {
	organizationId: v.string(),
	url: v.string(),
	maxDepth: v.number(),
	options: crawlOptionsValidator,
};
export type CreateJobArgs = ObjectType<typeof createJobArgs>;

export const updateJobStatusArgs = {
	jobId: v.id("crawlJobs"),
	status: crawlStatusValidator,
	error: v.optional(v.string()),
	pagesVisited: v.optional(v.number()),
	resourcesFound: v.optional(v.number()),
};
export type UpdateJobStatusArgs = ObjectType<typeof updateJobStatusArgs>;

export const updateJobProgressArgs = {
	jobId: v.id("crawlJobs"),
	pagesVisited: v.number(),
	resourcesFound: v.number(),
};
export type UpdateJobProgressArgs = ObjectType<typeof updateJobProgressArgs>;

export const saveResultFields = {
	url: v.string(),
	type: crawlResourceTypeValidator,
	title: v.string(),
	description: v.optional(v.string()),
	size: v.optional(v.number()),
	sourceUrl: v.string(),
	contentHash: v.string(),
	text: v.optional(v.string()),
};
export const saveResultsArgs = {
	jobId: v.id("crawlJobs"),
	resources: v.array(v.object(saveResultFields)),
};
export type SaveResultsArgs = ObjectType<typeof saveResultsArgs>;

export const markAsAddedArgs = {
	resourceId: v.id("crawlResults"),
	embeddingSignature: v.string(),
};
export type MarkAsAddedArgs = ObjectType<typeof markAsAddedArgs>;
