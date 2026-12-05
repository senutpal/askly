import type { PaginationResult } from "convex/server";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import {
	adjustConversationStats,
	countConversations,
} from "../lib/conversationStats";
import { ErrorCodes } from "../lib/errors";
import { authedMutation, authedQuery } from "../lib/functions";
import {
	type MembershipRole,
	requireDepartmentAccess,
	scopedDepartment,
} from "../lib/rbac";
import { uniqueDoc } from "../lib/uniqueDoc";
import {
	conversationListItemValidator,
	conversationStatsValidator,
	conversationStatusValidator,
	conversationWithContactSessionValidator,
	paginationResultValidator,
} from "../lib/validators";
import { emitWebhookEvent } from "../lib/webhookEvents";

export const updateStatus = authedMutation({
	args: {
		conversationId: v.id("conversations"),
		status: conversationStatusValidator,
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const conversation = await ctx.db.get(args.conversationId);
		if (!conversation) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Conversation Not Found",
			});
		}

		if (conversation.organizationId !== ctx.orgId) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Conversation does not belong to your organization",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		if (conversation.status === args.status) return null;

		await ctx.db.patch(args.conversationId, {
			status: args.status,
			...(args.status === "escalated"
				? { handoffAt: conversation.handoffAt ?? Date.now() }
				: {}),
		});
		await adjustConversationStats(ctx, {
			organizationId: ctx.orgId,
			from: conversation.status,
			to: args.status,
		});

		if (args.status === "escalated" || args.status === "resolved") {
			await emitWebhookEvent(ctx, {
				organizationId: conversation.organizationId,
				type:
					args.status === "escalated"
						? "conversation.escalated"
						: "conversation.resolved",
				data: {
					conversationId: conversation._id,
					threadId: conversation.threadId,
					organizationId: conversation.organizationId,
					contactSessionId: conversation.contactSessionId,
					status: args.status,
				},
			});
		}

		if (args.status === "escalated") {
			await ctx.scheduler.runAfter(0, internal.system.handoffPackets.generate, {
				threadId: conversation.threadId,
			});
		}

		return null;
	},
});

export const getOne = authedQuery({
	args: {
		conversationId: v.id("conversations"),
	},
	returns: conversationWithContactSessionValidator,
	handler: async (ctx, args) => {
		const conversation = await ctx.db.get(args.conversationId);
		if (!conversation) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Message Not Found",
			});
		}

		if (conversation.organizationId !== ctx.orgId) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Invalid Organization ID",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		const contactSession = await ctx.db.get(conversation.contactSessionId);

		if (!contactSession) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Contact Session Not Found",
			});
		}

		return {
			...conversation,
			contactSession,
		};
	},
});

export const getMany = authedQuery({
	args: {
		paginationOpts: paginationOptsValidator,
		status: v.optional(conversationStatusValidator),
	},
	returns: paginationResultValidator(conversationListItemValidator),
	handler: async (ctx, args) => {
		const conversations: PaginationResult<Doc<"conversations">> =
			await scopedConversationsQuery(ctx, args.status)
				.order("desc")
				.paginate(args.paginationOpts);

		const conversationsWithAdditionalData = await Promise.all(
			conversations.page.map(async (conversation) => {
				const contactSession = await ctx.db.get(conversation.contactSessionId);

				if (!contactSession) {
					return null;
				}

				return {
					...conversation,
					lastMessage: conversation.lastMessage ?? null,
					contactSession,
				};
			}),
		);

		const validConversations = conversationsWithAdditionalData.filter(
			(conv): conv is NonNullable<typeof conv> => conv != null,
		);

		return {
			...conversations,
			page: validConversations,
		};
	},
});

export const getStats = authedQuery({
	args: {},
	returns: conversationStatsValidator,
	handler: async (ctx) => {
		const stats = await uniqueDoc(
			ctx.db
				.query("conversationStats")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", ctx.orgId),
				),
		);

		if (stats) {
			const total = stats.unresolved + stats.escalated + stats.resolved;

			return {
				unresolved: stats.unresolved,
				escalated: stats.escalated,
				resolved: stats.resolved,
				total,
			};
		}

		const counts = await countConversations(ctx.db, ctx.orgId);

		return {
			...counts,
			total: counts.unresolved + counts.escalated + counts.resolved,
		};
	},
});

const scopedConversationsQuery = (
	ctx: QueryCtx & {
		orgId: string;
		role: MembershipRole;
		department: string | null;
	},
	status: Doc<"conversations">["status"] | undefined,
) => {
	const scoped = scopedDepartment(ctx);
	const base = status
		? ctx.db
				.query("conversations")
				.withIndex("by_status_and_organization_id", (q) =>
					q.eq("status", status).eq("organizationId", ctx.orgId),
				)
		: ctx.db
				.query("conversations")
				.withIndex("by_organization_id", (q) =>
					q.eq("organizationId", ctx.orgId),
				);

	if (scoped === null) return base;

	return base.filter((q) =>
		q.or(
			q.eq(q.field("department"), scoped),
			q.eq(q.field("department"), undefined),
		),
	);
};

export const setDepartment = authedMutation({
	args: {
		conversationId: v.id("conversations"),
		department: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const conversation = await ctx.db.get(args.conversationId);
		if (!conversation) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Conversation Not Found",
			});
		}

		if (conversation.organizationId !== ctx.orgId) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Conversation does not belong to your organization",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		const nextDepartment =
			args.department === undefined || args.department.trim().length === 0
				? undefined
				: args.department.trim();

		if (
			ctx.role !== "admin" &&
			ctx.department !== null &&
			nextDepartment !== ctx.department
		) {
			throw new ConvexError({
				code: ErrorCodes.FORBIDDEN,
				message:
					"Department-scoped members can only assign their own department",
			});
		}

		await ctx.db.patch(args.conversationId, { department: nextDepartment });
		return null;
	},
});
