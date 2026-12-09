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
		<div className="flex flex-wrap items-center gap-4 border-b border-hairline bg-surface-1 px-4 py-2 text-[11px] text-ink-subtle">
			<span className="flex items-center gap-1.5">
				<ThumbsUp aria-hidden="true" className="size-3.5" />
				<span className="font-medium tabular-nums text-ink-muted">
					{csat.answerUp}
				</span>
				helpful
			</span>
			<span className="flex items-center gap-1.5">
				<ThumbsDown aria-hidden="true" className="size-3.5" />
				<span className="font-medium tabular-nums text-ink-muted">
					{csat.answerDown}
				</span>
				not helpful
			</span>
			{csat.handoff !== null && (
				<span className="flex items-center gap-1.5">
					<Star aria-hidden="true" className="size-3.5" />
					Handoff
					<span className="font-medium tabular-nums text-ink-muted">
						{csat.handoff}/5
					</span>
				</span>
			)}
		</div>
	);
};
