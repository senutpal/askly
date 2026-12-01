"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { Star, ThumbsDown, ThumbsUp } from "lucide-react";

export const ConversationCsatBadge = ({
	conversationId,
}: {
	conversationId: Id<"conversations">;
}) => {
	const csat = useQuery(api.private.csat.getForConversation, {
		conversationId,
	});

	if (
		!csat ||
		(csat.answerUp === 0 && csat.answerDown === 0 && csat.handoff === null)
	) {
		return null;
	}

	return (
		<div className="flex flex-wrap items-center gap-4 border-b bg-background px-3 py-1.5 text-xs text-muted-foreground">
			<span className="flex items-center gap-1">
				<ThumbsUp aria-hidden="true" className="size-3.5" />
				{csat.answerUp} helpful
			</span>
			<span className="flex items-center gap-1">
				<ThumbsDown aria-hidden="true" className="size-3.5" />
				{csat.answerDown} not helpful
			</span>
			{csat.handoff !== null && (
				<span className="flex items-center gap-1">
					<Star aria-hidden="true" className="size-3.5" />
					Handoff {csat.handoff}/5
				</span>
			)}
		</div>
	);
};
