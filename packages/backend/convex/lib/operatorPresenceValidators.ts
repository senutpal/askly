import { type Infer, v } from "convex/values";

export const OPERATOR_AVAILABILITY_WINDOW_MS = 2 * 60 * 1000;

export const operatorPresenceStatusValidator = v.union(
	v.literal("available"),
	v.literal("away"),
);

export type OperatorPresenceStatus = Infer<
	typeof operatorPresenceStatusValidator
>;

export const operatorPresenceFields = {
	organizationId: v.string(),
	userId: v.string(),
	status: operatorPresenceStatusValidator,
	lastSeenAt: v.number(),
};

export const operatorAvailabilityValidator = v.object({
	status: v.union(v.literal("online"), v.literal("away")),
	onlineOperators: v.number(),
	lastSeenAt: v.union(v.number(), v.null()),
	availableLastSeenAt: v.union(v.number(), v.null()),
	windowMs: v.number(),
});

export type OperatorAvailability = Infer<typeof operatorAvailabilityValidator>;
