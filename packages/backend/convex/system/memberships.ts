import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { findMembership } from "../lib/functions";
import { membershipValidator } from "../lib/rbac";

export const getForUser = internalQuery({
	args: {
		organizationId: v.string(),
		userId: v.string(),
	},
	returns: v.union(membershipValidator, v.null()),
	handler: async (ctx, args) => {
		return await findMembership(ctx.db, args.organizationId, args.userId);
	},
});
