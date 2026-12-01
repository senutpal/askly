import type { UserIdentity } from "convex/server";
import { ConvexError } from "convex/values";
import {
	customAction,
	customMutation,
	customQuery,
} from "convex-helpers/server/customFunctions";
import { internal } from "../_generated/api";
import {
	action,
	type DatabaseReader,
	mutation,
	query,
} from "../_generated/server";
import { ErrorCodes } from "./errors";
import {
	type Membership,
	type MembershipRole,
	normalizeMembership,
	requireWrite,
	resolveDepartment,
	resolveRole,
} from "./rbac";
import { uniqueDoc } from "./uniqueDoc";

type AuthCtx = {
	auth: {
		getUserIdentity: () => Promise<UserIdentity | null>;
	};
};

type MembershipLookup = (
	organizationId: string,
	userId: string,
) => Promise<Membership | null>;

export const findMembership = async (
	db: DatabaseReader,
	organizationId: string,
	userId: string,
): Promise<Membership | null> => {
	if (userId.length === 0) return null;

	const doc = await uniqueDoc(
		db
			.query("memberships")
			.withIndex("by_organization_and_user", (q) =>
				q.eq("organizationId", organizationId).eq("userId", userId),
			),
	);

	return normalizeMembership(doc);
};

const resolveAuth = async (ctx: AuthCtx, lookup: MembershipLookup) => {
	const identity = await ctx.auth.getUserIdentity();

	if (!identity) {
		throw new ConvexError({
			code: ErrorCodes.UNAUTHORIZED,
			message: "Identity Not Found",
		});
	}

	const orgId =
		typeof identity.orgId === "string" && identity.orgId.length > 0
			? identity.orgId
			: null;

	if (!orgId) {
		throw new ConvexError({
			code: ErrorCodes.UNAUTHORIZED,
			message: "Organization Not Found",
		});
	}

	const userId = typeof identity.subject === "string" ? identity.subject : "";
	const clerkOrgRole =
		typeof identity.orgRole === "string" ? identity.orgRole : null;
	const membership = await lookup(orgId, userId);
	const role: MembershipRole = resolveRole(membership, clerkOrgRole);
	const department = resolveDepartment(membership);

	return {
		identity,
		orgId,
		userId,
		orgRole: clerkOrgRole,
		membership,
		role,
		department,
	};
};

export const authedQuery = customQuery(query, {
	args: {},
	input: async (ctx) => ({
		ctx: await resolveAuth(ctx, (organizationId, userId) =>
			findMembership(ctx.db, organizationId, userId),
		),
		args: {},
	}),
});

export const authedMutation = customMutation(mutation, {
	args: {},
	input: async (ctx) => {
		const resolved = await resolveAuth(ctx, (organizationId, userId) =>
			findMembership(ctx.db, organizationId, userId),
		);
		requireWrite(resolved);
		return { ctx: resolved, args: {} };
	},
});

export const authedAction = customAction(action, {
	args: {},
	input: async (ctx) => {
		const resolved = await resolveAuth(ctx, (organizationId, userId) =>
			ctx.runQuery(internal.system.memberships.getForUser, {
				organizationId,
				userId,
			}),
		);
		requireWrite(resolved);
		return { ctx: resolved, args: {} };
	},
});
