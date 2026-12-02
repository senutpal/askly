import { type Infer, v } from "convex/values";

export const widgetThemingPositionValidator = v.union(
	v.literal("bottom-right"),
	v.literal("bottom-left"),
);

export const widgetThemingColorsValidator = v.object({
	primary: v.optional(v.string()),
	background: v.optional(v.string()),
	text: v.optional(v.string()),
	surface: v.optional(v.string()),
});

export const widgetThemingBrandingValidator = v.object({
	name: v.optional(v.string()),
	url: v.optional(v.string()),
	showPoweredBy: v.optional(v.boolean()),
});

export const widgetThemingValidator = v.object({
	colors: v.optional(widgetThemingColorsValidator),
	logo: v.optional(v.string()),
	font: v.optional(v.string()),
	position: v.optional(widgetThemingPositionValidator),
	branding: v.optional(widgetThemingBrandingValidator),
});

export type WidgetTheming = Infer<typeof widgetThemingValidator>;
export type WidgetThemingColors = Infer<typeof widgetThemingColorsValidator>;
export type WidgetThemingBranding = Infer<
	typeof widgetThemingBrandingValidator
>;
export type WidgetThemingPosition = Infer<
	typeof widgetThemingPositionValidator
>;
