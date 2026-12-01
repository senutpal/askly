import { ConvexError, v } from "convex/values";
import { ANALYTICS_DAY_MS, startOfUtcDay } from "../lib/analytics";
import { analyticsRangeDaysValidator } from "../lib/analyticsValidators";
import { aggregateCsatOverview, listCsatRatings } from "../lib/csatStore";
import {
	csatConversationValidator,
	csatOverviewValidator,
} from "../lib/csatValidators";
import { ErrorCodes } from "../lib/errors";
import { authedQuery } from "../lib/functions";
import { requireDepartmentAccess } from "../lib/rbac";

export const getForConversation = authedQuery({
	args: { conversationId: v.id("conversations") },
	returns: csatConversationValidator,
	handler: async (ctx, args) => {
		const conversation = await ctx.db.get(args.conversationId);
		if (!conversation) {
			throw new ConvexError({
				code: ErrorCodes.NOT_FOUND,
				message: "Conversation not found",
			});
		}
		if (conversation.organizationId !== ctx.orgId) {
			throw new ConvexError({
				code: ErrorCodes.UNAUTHORIZED,
				message: "Conversation does not belong to your organization",
			});
		}

		requireDepartmentAccess(ctx, conversation.department ?? null);

		const ratings = await listCsatRatings(ctx, {
			organizationId: ctx.orgId,
			conversationId: args.conversationId,
		});
		const handoff = ratings.find((rating) => rating.kind === "handoff");

		return {
			answerUp: ratings.filter((rating) => rating.value === "up").length,
			answerDown: ratings.filter((rating) => rating.value === "down").length,
			handoff:
				handoff && typeof handoff.value === "number" ? handoff.value : null,
		};
	},
});

export const getOverview = authedQuery({
	args: { days: analyticsRangeDaysValidator },
	returns: csatOverviewValidator,
	handler: async (ctx, args) => {
		const today = startOfUtcDay(Date.now());
		const start = today - (args.days - 1) * ANALYTICS_DAY_MS;
		const totals = await aggregateCsatOverview(ctx, {
			organizationId: ctx.orgId,
			start,
			end: today,
		});

		return { ...totals, generatedAt: Date.now() };
	},
});
