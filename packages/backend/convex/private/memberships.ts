import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { appError, ErrorCodes } from "../lib/errors";
import { authedMutation, authedQuery } from "../lib/functions";
import {
	isAdmin,
	isClerkOrgAdmin,
	isEffectiveAdmin,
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
		requireAdmin(ctx);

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

		if (userId === ctx.userId && args.role !== "admin") {
			await assertAnotherAdminRemains(ctx, userId);
		}

		const existing = await findExisting(ctx, ctx.orgId, userId);
		const updatedAt = Date.now();

		const patch: {
			role: typeof args.role;
			updatedAt: number;
			department?: string;
		} = {
			role: args.role,
			updatedAt,
		};

		if (args.department !== undefined) {
			const trimmed = args.department.trim();
			patch.department = trimmed.length > 0 ? trimmed : undefined;
		}

		if (existing) {
			await ctx.db.patch(existing._id, patch);
		} else {
			await ctx.db.insert("memberships", {
				organizationId: ctx.orgId,
				userId,
				role: args.role,
				...(args.department !== undefined && patch.department !== undefined
					? { department: patch.department }
					: {}),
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

		const userId = args.userId.trim();
		const existing = await findExisting(ctx, ctx.orgId, userId);

		if (existing) {
			if (userId === ctx.userId) {
				const callerRetainsAdmin = isClerkOrgAdmin(ctx.orgRole);
				if (!callerRetainsAdmin) {
					await assertAnotherAdminRemains(ctx, userId);
				}
			}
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

const effectiveAdminUserIds = async (
	ctx: MutationCtx,
	organizationId: string,
	callerUserId: string,
	callerClerkAdmin: boolean,
): Promise<Set<string>> => {
	const memberships = await ctx.db
		.query("memberships")
		.withIndex("by_organization_id", (q) =>
			q.eq("organizationId", organizationId),
		)
		.collect();

	const byUser = new Map(memberships.map((m) => [m.userId, m]));
	const userIds = new Set<string>(byUser.keys());
	userIds.add(callerUserId);
	const admins = new Set<string>();
	for (const id of userIds) {
		const membership = normalizeMembership(byUser.get(id) ?? null);
		const clerkRole =
			id === callerUserId && callerClerkAdmin ? "org:admin" : null;
		if (isEffectiveAdmin(membership, clerkRole)) admins.add(id);
	}
	return admins;
};

const assertAnotherAdminRemains = async (
	ctx: MutationCtx & { orgId: string; userId: string; orgRole: string | null },
	excludedUserId: string,
): Promise<void> => {
	const admins = await effectiveAdminUserIds(
		ctx,
		ctx.orgId,
		ctx.userId,
		isClerkOrgAdmin(ctx.orgRole),
	);
	const anotherAdminRemains = [...admins].some((id) => id !== excludedUserId);
	if (!anotherAdminRemains) {
		throw appError(
			ErrorCodes.FORBIDDEN,
			"Cannot remove the final organization admin",
		);
	}
};
