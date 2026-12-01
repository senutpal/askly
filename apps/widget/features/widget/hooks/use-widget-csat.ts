"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { useMutation, useQuery } from "convex/react";
import { useCallback } from "react";

export type AnswerRating = "up" | "down";
export type HandoffRating = 1 | 2 | 3 | 4 | 5;

export const useWidgetCsat = (
	contactSessionId: Id<"contactSessions"> | null,
	conversationId: Id<"conversations"> | null,
) => {
	const ratings = useQuery(
		api.public.csat.getForConversation,
		contactSessionId && conversationId
			? { contactSessionId, conversationId }
			: "skip",
	);
	const rateAnswer = useMutation(api.public.csat.rateAnswer);
	const rateHandoff = useMutation(api.public.csat.rateHandoff);

	const onRateAnswer = useCallback(
		(answerId: string, value: AnswerRating) => {
			if (!contactSessionId || !conversationId) return Promise.resolve();
			return rateAnswer({
				contactSessionId,
				conversationId,
				answerId,
				value,
			});
		},
		[contactSessionId, conversationId, rateAnswer],
	);

	const onRateHandoff = useCallback(
		(value: HandoffRating) => {
			if (!contactSessionId || !conversationId) return Promise.resolve();
			return rateHandoff({ contactSessionId, conversationId, value });
		},
		[contactSessionId, conversationId, rateHandoff],
	);

	return { ratings, onRateAnswer, onRateHandoff };
};
