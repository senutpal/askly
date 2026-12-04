import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import { providerFailure } from "./aiErrors";

export const recordFailure = async (
	ctx: ActionCtx,
	threadId: string,
	idempotencyKey: string | undefined,
	claimToken: string | undefined,
	error: unknown,
) => {
	if (!idempotencyKey || !claimToken) return;
	try {
		await ctx.runMutation(internal.system.messageRequests.failMessageRequest, {
			threadId,
			key: idempotencyKey,
			claimToken,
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
	claimToken: string | undefined,
) => {
	if (!idempotencyKey || !claimToken) return;
	try {
		await ctx.runMutation(
			internal.system.messageRequests.completeMessageRequest,
			{ threadId, key: idempotencyKey, claimToken },
		);
	} catch (error) {
		console.error("Failed to complete chat request", error);
	}
};
