import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { ErrorCodes } from "../lib/errors";
import { authedMutation, authedQuery } from "../lib/functions";
import {
	isAdmin,
	membershipRoleValidator,
	membershipValidator,
	normalizeMembership,
	requireAdmin,
} from "../lib/rbac";
import { uniqueDoc } from "../lib/uniqueDoc";

const currentMembershipValidator = v.object({
	role: membershipRoleValidator,
	department: v.union(v.string(), v.null()),
	isAdmin: v.boolean(),
	membership: v.union(membershipValidator, v.null()),
});

export const list = authedQuery({
	args: {},
	returns: v.array(membershipValidator),
	handler: async (ctx) => {
		const docs = await ctx.db
			.query("memberships")
			.withIndex("by_organization_id", (q) => q.eq("organizationId", ctx.orgId))
			.collect();

		return docs
			.map((doc) => normalizeMembership(doc))
			.filter((m): m is NonNullable<typeof m> => m !== null);
	},
});

export const myRole = authedQuery({
	args: {},
	returns: currentMembershipValidator,
	handler: (ctx) => {
		return {
			role: ctx.role,
			department: ctx.department,
			isAdmin: isAdmin(ctx),
			membership: ctx.membership,
		};
	},
});

export const setRole = authedMutation({
	args: {
		userId: v.string(),
		role: membershipRoleValidator,
		department: v.optional(v.string()),
	},
	returns: membershipValidator,
	handler: async (ctx, args) => {
		requireAdmin(ctx);

		const userId = args.userId.trim();
		if (userId.length === 0) {
			throw new ConvexError({
				code: ErrorCodes.BAD_REQUEST,
				message: "User id is required",
			});
		}

		const department = normalizeDepartment(args.department);
		const existing = await findExisting(ctx, ctx.orgId, userId);
		const updatedAt = Date.now();

		if (existing) {
			await ctx.db.patch(existing._id, {
				role: args.role,
				department: department ?? undefined,
				updatedAt,
			});
		} else {
			await ctx.db.insert("memberships", {
				organizationId: ctx.orgId,
				userId,
				role: args.role,
				...(department === null ? {} : { department }),
				updatedAt,
			});
		}

		const saved = await findExisting(ctx, ctx.orgId, userId);
		const normalized = normalizeMembership(saved);
		if (!normalized) {
			throw new ConvexError({
				code: ErrorCodes.CONFLICT,
				message: "Membership not saved",
			});
		}
		return normalized;
	},
});

export const remove = authedMutation({
	args: {
		userId: v.string(),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		requireAdmin(ctx);

		const existing = await findExisting(ctx, ctx.orgId, args.userId.trim());
		if (existing) {
			await ctx.db.delete(existing._id);
		}
		return null;
	},
});

const findExisting = async (
	ctx: MutationCtx,
	organizationId: string,
	userId: string,
): Promise<Doc<"memberships"> | null> => {
	return await uniqueDoc(
		ctx.db
			.query("memberships")
			.withIndex("by_organization_and_user", (q) =>
				q.eq("organizationId", organizationId).eq("userId", userId),
			),
	);
};

const normalizeDepartment = (department: string | undefined): string | null => {
	if (department === undefined) return null;
	const trimmed = department.trim();
	return trimmed.length > 0 ? trimmed : null;
};
