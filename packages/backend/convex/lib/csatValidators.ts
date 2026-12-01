import { type Infer, v } from "convex/values";

export const CSAT_ANSWER_TARGET_MAX = 200;
export const CSAT_HANDOFF_TARGET = "handoff";

export const csatKindValidator = v.union(
	v.literal("answer"),
	v.literal("handoff"),
);

export const csatAnswerValueValidator = v.union(
	v.literal("up"),
	v.literal("down"),
);

export const csatHandoffValueValidator = v.union(
	v.literal(1),
	v.literal(2),
	v.literal(3),
	v.literal(4),
	v.literal(5),
);

export const csatValueValidator = v.union(
	csatAnswerValueValidator,
	csatHandoffValueValidator,
);

export type CsatAnswerValue = Infer<typeof csatAnswerValueValidator>;
export type CsatHandoffValue = Infer<typeof csatHandoffValueValidator>;
export type CsatValue = Infer<typeof csatValueValidator>;

export const csatConversationValidator = v.object({
	answerUp: v.number(),
	answerDown: v.number(),
	handoff: v.union(csatHandoffValueValidator, v.null()),
});

export const csatVisitorValidator = v.object({
	answers: v.array(
		v.object({
			answerId: v.string(),
			value: csatAnswerValueValidator,
		}),
	),
	handoff: v.union(csatHandoffValueValidator, v.null()),
});

export const csatOverviewValidator = v.object({
	answerUp: v.number(),
	answerDown: v.number(),
	handoffCount: v.number(),
	handoffAverage: v.number(),
	generatedAt: v.number(),
});
