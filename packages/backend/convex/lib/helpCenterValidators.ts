import { type Infer, v } from "convex/values";

export const HELP_CENTER_DEFAULT_LIMIT = 25;
export const HELP_CENTER_MAX_LIMIT = 50;
export const HELP_CENTER_SCAN_LIMIT = 500;
export const HELP_CENTER_MAX_CHUNKS = 40;
export const HELP_CENTER_CHUNK_BATCH = 20;
export const HELP_CENTER_MAX_CHARACTERS = 40000;

const HELP_CENTER_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export const isHelpCenterId = (value: string): boolean =>
	HELP_CENTER_ID_PATTERN.test(value);

export const helpCenterDocumentSummaryValidator = v.object({
	id: v.string(),
	title: v.string(),
	category: v.union(v.string(), v.null()),
	revisedAt: v.union(v.number(), v.null()),
});

export const helpCenterDocumentsValidator = v.object({
	organizationFound: v.boolean(),
	documents: v.array(helpCenterDocumentSummaryValidator),
	hasMore: v.boolean(),
});

export const helpCenterDocumentValidator = v.object({
	id: v.string(),
	title: v.string(),
	category: v.union(v.string(), v.null()),
	revisedAt: v.union(v.number(), v.null()),
	content: v.string(),
	truncated: v.boolean(),
});

export const helpCenterDocumentResultValidator = v.union(
	helpCenterDocumentValidator,
	v.null(),
);

export const organizationStatusValidator = v.object({
	found: v.boolean(),
});

export type HelpCenterDocumentSummary = Infer<
	typeof helpCenterDocumentSummaryValidator
>;
export type HelpCenterDocuments = Infer<typeof helpCenterDocumentsValidator>;
export type HelpCenterDocument = Infer<typeof helpCenterDocumentValidator>;
export type OrganizationStatus = Infer<typeof organizationStatusValidator>;
