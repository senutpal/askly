import { v } from "convex/values";
import {
	action,
	internalAction,
	internalMutation,
	internalQuery,
	mutation,
	query,
} from "../_generated/server";
import {
	cancelCrawlHandler,
	executeCrawlHandler,
	getJobHandler,
	getResultsHandler,
	startCrawlHandler,
} from "./webCrawlCrawlHandlers";
import {
	addSelectedResourcesHandler,
	addSingleResourceHandler,
	startImportHandler,
} from "./webCrawlImportHandlers";
import {
	createJobHandler,
	getJobDocumentHandler,
	getResourceHandler,
	markAsAddedHandler,
	saveResultsHandler,
	updateJobProgressHandler,
	updateJobStatusHandler,
} from "./webCrawlJobHandlers";
import {
	addSelectedResourcesArgs,
	addSelectedResourcesReturns,
	addSingleResourceArgs,
	crawlJobValidator,
	crawlResultValidator,
	createJobArgs,
	executeCrawlArgs,
	getResultsArgs,
	getResultsReturns,
	jobIdArgs,
	markAsAddedArgs,
	resourceIdArgs,
	resourceImportResultValidator,
	saveResultsArgs,
	startCrawlArgs,
	startCrawlReturns,
	updateJobProgressArgs,
	updateJobStatusArgs,
} from "./webCrawlValidators";

export const startCrawl = action({
	args: startCrawlArgs,
	returns: startCrawlReturns,
	handler: startCrawlHandler,
});

export const executeCrawl = internalAction({
	args: executeCrawlArgs,
	returns: v.null(),
	handler: executeCrawlHandler,
});

export const getJob = query({
	args: jobIdArgs,
	returns: crawlJobValidator,
	handler: getJobHandler,
});

export const cancelCrawl = mutation({
	args: jobIdArgs,
	returns: v.object({ cancelled: v.boolean() }),
	handler: cancelCrawlHandler,
});

export const getResults = query({
	args: getResultsArgs,
	returns: getResultsReturns,
	handler: getResultsHandler,
});

export const startImport = mutation({
	args: jobIdArgs,
	returns: v.null(),
	handler: startImportHandler,
});

export const addSingleResource = action({
	args: addSingleResourceArgs,
	returns: resourceImportResultValidator,
	handler: addSingleResourceHandler,
});

export const addSelectedResources = action({
	args: addSelectedResourcesArgs,
	returns: addSelectedResourcesReturns,
	handler: addSelectedResourcesHandler,
});

export const createJob = internalMutation({
	args: createJobArgs,
	returns: v.id("crawlJobs"),
	handler: createJobHandler,
});

export const updateJobStatus = internalMutation({
	args: updateJobStatusArgs,
	returns: v.null(),
	handler: updateJobStatusHandler,
});

export const updateJobProgress = internalMutation({
	args: updateJobProgressArgs,
	returns: v.null(),
	handler: updateJobProgressHandler,
});

export const saveResults = internalMutation({
	args: saveResultsArgs,
	returns: v.number(),
	handler: saveResultsHandler,
});

export const getResource = internalQuery({
	args: resourceIdArgs,
	returns: v.union(crawlResultValidator, v.null()),
	handler: getResourceHandler,
});

export const getJobDocument = internalQuery({
	args: jobIdArgs,
	returns: v.union(crawlJobValidator, v.null()),
	handler: getJobDocumentHandler,
});

export const markAsAdded = internalMutation({
	args: markAsAddedArgs,
	returns: v.null(),
	handler: markAsAddedHandler,
});
