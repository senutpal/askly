import { v } from "convex/values";

export const documentRevisionSourceTypeValidator = v.union(
	v.literal("upload"),
	v.literal("web"),
);

export const documentRevisionValidator = v.object({
	documentKey: v.string(),
	title: v.string(),
	sourceType: documentRevisionSourceTypeValidator,
	sourceUrl: v.optional(v.string()),
	revisedAt: v.number(),
});
