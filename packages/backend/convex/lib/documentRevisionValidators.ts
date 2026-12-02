import { type Infer, v } from "convex/values";

export const documentRevisionSourceTypeValidator = v.union(
	v.literal("upload"),
	v.literal("web"),
);

export type DocumentRevisionSourceType = Infer<
	typeof documentRevisionSourceTypeValidator
>;

export const documentRevisionValidator = v.object({
	documentKey: v.string(),
	title: v.string(),
	sourceType: documentRevisionSourceTypeValidator,
	sourceUrl: v.optional(v.string()),
	revisedAt: v.number(),
});
