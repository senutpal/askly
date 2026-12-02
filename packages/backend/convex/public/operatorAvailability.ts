import { v } from "convex/values";
import { query } from "../_generated/server";
import { getOperatorAvailability } from "../lib/operatorAvailability";
import { operatorAvailabilityValidator } from "../lib/operatorPresenceValidators";

export const get = query({
	args: { organizationId: v.string() },
	returns: operatorAvailabilityValidator,
	handler: async (ctx, args) => {
		return await getOperatorAvailability(ctx, args.organizationId);
	},
});
