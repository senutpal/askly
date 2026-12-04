import { ConvexError, v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { ErrorCodes } from "../lib/errors";
import { uniqueDoc } from "../lib/uniqueDoc";
import { providerFailureValidator } from "../lib/validators";

export const MESSAGE_REQUEST_STALE_MS = 60_000;

const claimResultValidator = v.union(
	v.object({ status: v.literal("duplicate"), completed: v.boolean() }),
	v.object({
		status: v.literal("claimed"),
		claimToken: v.string(),
		staleOrder: v.optional(v.number()),
	}),
);

export const findMessageRequest = (
	ctx: MutationCtx,
	threadId: string,
	key: string,
) =>
	uniqueDoc(
		ctx.db
			.query("messageRequests")
			.withIndex("by_thread_and_key", (q) =>
				q.eq("threadId", threadId).eq("key", key),
			),
	);

export const requirePendingMessageRequest = async (
	ctx: MutationCtx,
	threadId: string,
	key: string,
	claimToken: string,
) => {
	const request = await findMessageRequest(ctx, threadId, key);
	if (request?.status !== "pending" || request.claimToken !== claimToken) {
		return null;
	}
	return request;
};

export const touchMessageRequest = async (
	ctx: MutationCtx,
	requestId: Id<"messageRequests">,
	at: number,
) => {
	await ctx.db.patch(requestId, { claimedAt: at });
};

export const claimMessageRequest = internalMutation({
	args: {
		threadId: v.string(),
		key: v.string(),
		contactSessionId: v.id("contactSessions"),
	},
	returns: claimResultValidator,
	handler: async (ctx, args) => {
		const existing = await findMessageRequest(ctx, args.threadId, args.key);

		if (existing) {
			if (existing.contactSessionId !== args.contactSessionId) {
				throw new ConvexError({
					code: ErrorCodes.FORBIDDEN,
					message: "Idempotency key belongs to another session",
				});
			}
			const stale = Date.now() - existing.claimedAt >= MESSAGE_REQUEST_STALE_MS;
			if (
				existing.status === "completed" ||
				(existing.status === "pending" && !stale)
			) {
				return {
					status: "duplicate" as const,
					completed: existing.status === "completed",
				};
			}
			const staleOrder = stale ? existing.promptOrder : undefined;
			const claimToken = crypto.randomUUID();
			await ctx.db.patch(existing._id, {
				status: "pending",
				claimedAt: Date.now(),
				claimToken,
				promptOrder: undefined,
				failure: undefined,
			});
			return {
				status: "claimed" as const,
				claimToken,
				...(staleOrder === undefined ? {} : { staleOrder }),
			};
		}

		const claimToken = crypto.randomUUID();
		await ctx.db.insert("messageRequests", {
			threadId: args.threadId,
			key: args.key,
			contactSessionId: args.contactSessionId,
			status: "pending",
			claimedAt: Date.now(),
			claimToken,
		});
		return { status: "claimed" as const, claimToken };
	},
});

export const attachMessageRequestOrder = internalMutation({
	args: {
		threadId: v.string(),
		key: v.string(),
		order: v.number(),
		claimToken: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const request = await findMessageRequest(ctx, args.threadId, args.key);
		if (
			request?.status === "pending" &&
			request.claimToken === args.claimToken
		) {
			await ctx.db.patch(request._id, { promptOrder: args.order });
		}
		return null;
	},
});

export const completeMessageRequest = internalMutation({
	args: {
		threadId: v.string(),
		key: v.string(),
		claimToken: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const request = await findMessageRequest(ctx, args.threadId, args.key);
		if (
			request?.status === "pending" &&
			request.claimToken === args.claimToken
		) {
			await ctx.db.patch(request._id, {
				status: "completed",
				failure: undefined,
			});
		}
		return null;
	},
});

export const failMessageRequest = internalMutation({
	args: {
		threadId: v.string(),
		key: v.string(),
		failure: providerFailureValidator,
		claimToken: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const request = await findMessageRequest(ctx, args.threadId, args.key);
		if (
			request?.status === "pending" &&
			request.claimToken === args.claimToken
		) {
			await ctx.db.patch(request._id, {
				status: "failed",
				promptOrder: undefined,
				failure: args.failure,
			});
		}
		return null;
	},
});

export const releaseMessageRequest = internalMutation({
	args: {
		threadId: v.string(),
		key: v.string(),
		claimToken: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const request = await findMessageRequest(ctx, args.threadId, args.key);
		if (
			request?.status === "pending" &&
			request.claimToken === args.claimToken
		) {
			await ctx.db.delete(request._id);
		}
		return null;
	},
});
