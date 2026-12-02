import { v } from "convex/values";
import { csvConnector } from "../lib/connectors/csvConnector";
import { jsonConnector } from "../lib/connectors/jsonConnector";
import { authedAction } from "../lib/functions";
import {
	ingestKnowledgeDocument,
	knowledgeIngestResultValidator,
} from "../lib/knowledgeIngest";

const connectorArgs = {
	filename: v.string(),
	bytes: v.bytes(),
	key: v.optional(v.string()),
	category: v.optional(v.string()),
	isPublic: v.optional(v.boolean()),
};

export const ingestCsv = authedAction({
	args: connectorArgs,
	returns: knowledgeIngestResultValidator,
	handler: async (ctx, args) =>
		ingestKnowledgeDocument(ctx, csvConnector, {
			organizationId: ctx.orgId,
			filename: args.filename,
			bytes: args.bytes,
			key: args.key,
			category: args.category ?? null,
			isPublic: args.isPublic === true,
		}),
});

export const ingestJson = authedAction({
	args: connectorArgs,
	returns: knowledgeIngestResultValidator,
	handler: async (ctx, args) =>
		ingestKnowledgeDocument(ctx, jsonConnector, {
			organizationId: ctx.orgId,
			filename: args.filename,
			bytes: args.bytes,
			key: args.key,
			category: args.category ?? null,
			isPublic: args.isPublic === true,
		}),
});
