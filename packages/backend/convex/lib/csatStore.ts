import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { startOfUtcDay } from "./analytics";
import type { CsatValue } from "./csatValidators";
import { uniqueDoc } from "./uniqueDoc";

type RatingLookup = {
	organizationId: string;
	conversationId: Id<"conversations">;
	kind: "answer" | "handoff";
	target: string;
};

export const findCsatRating = async (
	ctx: QueryCtx | MutationCtx,
	args: RatingLookup,
) =>
	await uniqueDoc(
		ctx.db
			.query("csatRatings")
			.withIndex("by_organization_and_conversation_and_kind_and_target", (q) =>
				q
					.eq("organizationId", args.organizationId)
					.eq("conversationId", args.conversationId)
					.eq("kind", args.kind)
					.eq("target", args.target),
			),
	);

export const upsertCsatRating = async (
	ctx: MutationCtx,
	args: RatingLookup & {
		contactSessionId: Id<"contactSessions">;
		value: CsatValue;
	},
) => {
	const existing = await findCsatRating(ctx, args);
	const now = Date.now();

	if (existing) {
		if (existing.value === args.value) {
			await ctx.db.delete(existing._id);
			return null;
		}
		await ctx.db.patch(existing._id, {
			value: args.value,
			day: startOfUtcDay(now),
			updatedAt: now,
		});
		return existing._id;
	}

	return await ctx.db.insert("csatRatings", {
		organizationId: args.organizationId,
		contactSessionId: args.contactSessionId,
		conversationId: args.conversationId,
		kind: args.kind,
		target: args.target,
		value: args.value,
		day: startOfUtcDay(now),
		createdAt: now,
		updatedAt: now,
	});
};

export const listCsatRatings = async (
	ctx: QueryCtx,
	args: {
		organizationId: string;
		conversationId: Id<"conversations">;
		contactSessionId?: Id<"contactSessions">;
	},
) => {
	const ratings = await ctx.db
		.query("csatRatings")
		.withIndex("by_organization_and_conversation_and_kind_and_target", (q) =>
			q
				.eq("organizationId", args.organizationId)
				.eq("conversationId", args.conversationId),
		)
		.collect();

	const contactSessionId = args.contactSessionId;
	if (!contactSessionId) return ratings;
	return ratings.filter(
		(rating) => rating.contactSessionId === contactSessionId,
	);
};

export const aggregateCsatOverview = async (
	ctx: QueryCtx,
	args: { organizationId: string; start: number; end: number },
) => {
	const ratings = await ctx.db
		.query("csatRatings")
		.withIndex("by_organization_and_day", (q) =>
			q
				.eq("organizationId", args.organizationId)
				.gte("day", args.start)
				.lte("day", args.end),
		)
		.collect();

	let answerUp = 0;
	let answerDown = 0;
	let handoffCount = 0;
	let handoffSum = 0;

	for (const rating of ratings) {
		if (rating.kind === "answer") {
			if (rating.value === "up") answerUp += 1;
			if (rating.value === "down") answerDown += 1;
			continue;
		}
		if (typeof rating.value === "number") {
			handoffCount += 1;
			handoffSum += rating.value;
		}
	}

	return {
		answerUp,
		answerDown,
		handoffCount,
		handoffAverage: handoffCount === 0 ? 0 : handoffSum / handoffCount,
	};
};
