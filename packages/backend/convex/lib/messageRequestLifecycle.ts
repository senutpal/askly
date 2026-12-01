import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import { providerFailure } from "./aiErrors";

export const recordFailure = async (
	ctx: ActionCtx,
	threadId: string,
	idempotencyKey: string | undefined,
	error: unknown,
) => {
	if (!idempotencyKey) return;
	try {
		await ctx.runMutation(internal.system.conversations.failMessageRequest, {
			threadId,
			key: idempotencyKey,
			failure: providerFailure(error),
		});
	} catch (cleanupError) {
		console.error("Failed to record chat failure", cleanupError);
	}
};

export const markComplete = async (
	ctx: ActionCtx,
	threadId: string,
	idempotencyKey: string | undefined,
) => {
	if (!idempotencyKey) return;
	try {
		await ctx.runMutation(
			internal.system.conversations.completeMessageRequest,
			{ threadId, key: idempotencyKey },
		);
	} catch (error) {
		console.error("Failed to complete chat request", error);
	}
};
