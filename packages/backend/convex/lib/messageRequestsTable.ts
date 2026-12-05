import { defineTable } from "convex/server";
import { v } from "convex/values";
import { providerFailureValidator } from "./validators";

export const messageRequestsTable = {
	messageRequests: defineTable({
		threadId: v.string(),
		key: v.string(),
		contactSessionId: v.id("contactSessions"),
		status: v.union(
			v.literal("pending"),
			v.literal("completed"),
			v.literal("failed"),
		),
		claimedAt: v.number(),
		claimToken: v.optional(v.string()),
		promptOrder: v.optional(v.number()),
		failure: v.optional(providerFailureValidator),
	}).index("by_thread_and_key", ["threadId", "key"]),
};
