import { v } from "convex/values";
import { appError, ErrorCodes } from "./errors";

export const MEMBERSHIP_ROLES = ["admin", "operator", "viewer"] as const;

export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];

export const membershipRoleValidator = v.union(
	v.literal("admin"),
	v.literal("operator"),
	v.literal("viewer"),
);

export const DEFAULT_MEMBERSHIP_ROLE: MembershipRole = "operator";

export const membershipFields = {
	organizationId: v.string(),
	userId: v.string(),
	role: membershipRoleValidator,
	department: v.optional(v.string()),
	updatedAt: v.optional(v.number()),
};

export const membershipValidator = v.object(membershipFields);

export type Membership = {
	organizationId: string;
	userId: string;
	role: MembershipRole;
	department?: string;
	updatedAt?: number;
};

export type AccessCtx = {
	orgId: string;
	userId: string;
	role: MembershipRole;
	department: string | null;
};

const CLERK_ADMIN_ROLES = new Set(["admin", "org:admin"]);

export const isClerkOrgAdmin = (orgRole: string | null): boolean =>
	orgRole !== null && CLERK_ADMIN_ROLES.has(orgRole);

export const resolveRole = (
	membership: Membership | null,
	clerkOrgRole: string | null,
): MembershipRole => {
	if (membership) return membership.role;
	if (isClerkOrgAdmin(clerkOrgRole)) return "admin";
	return DEFAULT_MEMBERSHIP_ROLE;
};

export const resolveDepartment = (
	membership: Membership | null,
): string | null => {
	const department = membership?.department;
	return typeof department === "string" && department.length > 0
		? department
		: null;
};

export const normalizeMembership = (
	doc: {
		organizationId: string;
		userId: string;
		role: MembershipRole;
		department?: string;
		updatedAt?: number;
	} | null,
): Membership | null => {
	if (!doc) return null;
	return {
		organizationId: doc.organizationId,
		userId: doc.userId,
		role: doc.role,
		...(doc.department === undefined ? {} : { department: doc.department }),
		...(doc.updatedAt === undefined ? {} : { updatedAt: doc.updatedAt }),
	};
};

export const isAdmin = (ctx: Pick<AccessCtx, "role">): boolean =>
	ctx.role === "admin";

export const isEffectiveAdmin = (
	membership: Membership | null,
	clerkOrgRole: string | null,
): boolean => resolveRole(membership, clerkOrgRole) === "admin";

export const canWrite = (ctx: Pick<AccessCtx, "role">): boolean =>
	ctx.role !== "viewer";

export const requireWrite = (ctx: Pick<AccessCtx, "role">): void => {
	if (!canWrite(ctx)) {
		throw appError(ErrorCodes.FORBIDDEN, "Viewer role is read-only");
	}
};

export const requireAdmin = (ctx: Pick<AccessCtx, "role">): void => {
	if (!isAdmin(ctx)) {
		throw appError(ErrorCodes.FORBIDDEN, "Admin role required");
	}
};

export const canAccessDepartment = (
	ctx: Pick<AccessCtx, "role" | "department">,
	resourceDepartment: string | null | undefined,
): boolean => {
	if (ctx.role === "admin") return true;
	if (ctx.department === null) return true;
	if (resourceDepartment === null || resourceDepartment === undefined) {
		return true;
	}
	return resourceDepartment === ctx.department;
};

export const requireDepartmentAccess = (
	ctx: Pick<AccessCtx, "role" | "department">,
	resourceDepartment: string | null | undefined,
): void => {
	if (!canAccessDepartment(ctx, resourceDepartment)) {
		throw appError(ErrorCodes.FORBIDDEN, "Outside your department");
	}
};

export const scopedDepartment = (
	ctx: Pick<AccessCtx, "role" | "department">,
): string | null => (ctx.role === "admin" ? null : ctx.department);
