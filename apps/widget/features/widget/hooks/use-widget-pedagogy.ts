"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { useAction } from "convex/react";
import { useCallback, useState } from "react";
import type { PedagogyMode } from "../components/screens/widget-answer-chips";

type ChatTurn = { id: string; role: string; text: string };

const previousQuestion = (messages: readonly ChatTurn[], answerId: string) => {
	const index = messages.findIndex((item) => item.id === answerId);
	for (let i = index - 1; i >= 0; i -= 1) {
		if (messages[i]?.role === "user") return messages[i]?.text ?? "";
	}
	return "";
};

export const useWidgetPedagogy = ({
	threadId,
	contactSessionId,
	messages,
	onError,
}: {
	threadId: string | undefined;
	contactSessionId: Id<"contactSessions"> | null;
	messages: readonly ChatTurn[];
	onError: (message: string) => void;
}) => {
	const createMessage = useAction(api.public.messages.create);
	const [isRerunning, setIsRerunning] = useState(false);

	const rerunAnswer = useCallback(
		async (answerId: string, mode: PedagogyMode) => {
			const original = previousQuestion(messages, answerId);
			if (!threadId || !contactSessionId || !original || isRerunning) return;
			const answerText =
				messages.find(
					(item) => item.id === answerId && item.role === "assistant",
				)?.text ?? "";
			const prompt = answerText
				? `${original}\n\nRephrase only this answer below; keep every fact; add nothing new:\n${answerText}`
				: original;
			setIsRerunning(true);
			try {
				await createMessage({
					threadId,
					prompt,
					contactSessionId,
					pedagogy: mode,
				});
			} catch {
				onError("That answer couldn't be regenerated. Please try again.");
			} finally {
				setIsRerunning(false);
			}
		},
		[contactSessionId, createMessage, isRerunning, messages, onError, threadId],
	);

	return { rerunAnswer, isRerunning };
};
