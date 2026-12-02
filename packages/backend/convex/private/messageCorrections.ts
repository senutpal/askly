import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { components } from "../_generated/api";
import { auditEventFields } from "../lib/audit";
import { authedQuery } from "../lib/functions";
import { requireDepartmentAccess } from "../lib/rbac";
import { uniqueDoc } from "../lib/uniqueDoc";
import { paginationResultValidator } from "../lib/validatorsPagination";

const auditEventDocValidator = v.object({
	_id: v.id("auditEvents"),
	_creationTime: v.number(),
	...auditEventFields,
});

export const listMessageCorrections = authedQuery({
	args: {
		messageId: v.string(),
		paginationOpts: paginationOptsValidator,
	},
	returns: paginationResultValidator(auditEventDocValidator),
	handler: async (ctx, args) => {
		const [message] = await ctx.runQuery(
			components.agent.messages.getMessagesByIds,
			{ messageIds: [args.messageId] },
		);
		if (!message) {
			return { page: [], isDone: true, continueCursor: "" };
		}

		const conversation = await uniqueDoc(
			ctx.db
				.query("conversations")
				.withIndex("by_thread_id", (q) => q.eq("threadId", message.threadId)),
		);
		if (!conversation || conversation.organizationId !== ctx.orgId) {
			return { page: [], isDone: true, continueCursor: "" };
		}
		requireDepartmentAccess(ctx, conversation.department ?? null);

		return await ctx.db
			.query("auditEvents")
			.withIndex("by_org_action_target", (q) =>
				q
					.eq("organizationId", ctx.orgId)
					.eq("action", "message.correction")
					.eq("target", args.messageId),
			)
			.order("desc")
			.paginate(args.paginationOpts);
	},
});
