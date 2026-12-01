import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { recordAnalyticsTurn } from "../lib/analyticsStore";

export const recordTurn = internalMutation({
	args: {
		organizationId: v.string(),
		prompt: v.string(),
		answered: v.boolean(),
		documents: v.array(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await recordAnalyticsTurn(ctx, {
			organizationId: args.organizationId,
			prompt: args.prompt,
			answered: args.answered,
			documents: args.documents,
			at: Date.now(),
		});
		return null;
	},
});
