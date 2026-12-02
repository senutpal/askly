import { type Infer, v } from "convex/values";

export const proactiveTriggerTypeValidator = v.union(
	v.literal("page"),
	v.literal("dwell"),
	v.literal("intent"),
);

export const proactiveActionValidator = v.union(
	v.literal("prompt"),
	v.literal("open-chat"),
);

export const proactiveTriggerMatchValidator = v.object({
	url: v.optional(v.string()),
	afterMs: v.optional(v.number()),
	keywords: v.optional(v.array(v.string())),
});

export const proactiveTriggerLimitsValidator = v.object({
	maxPerSession: v.optional(v.number()),
	cooldownMs: v.optional(v.number()),
});

export const proactiveTriggerValidator = v.object({
	id: v.optional(v.string()),
	type: proactiveTriggerTypeValidator,
	match: v.optional(proactiveTriggerMatchValidator),
	message: v.string(),
	action: v.optional(proactiveActionValidator),
	limits: v.optional(proactiveTriggerLimitsValidator),
});

export const proactiveTriggersValidator = v.array(proactiveTriggerValidator);

export type ProactiveTrigger = Infer<typeof proactiveTriggerValidator>;
