"use client";

import type { Doc } from "@workspace/backend/types";
import { Button, Skeleton } from "@workspace/ui";
import { ClockIcon, CopyIcon, MoreHorizontalIcon } from "lucide-react";
import { formatWaitTime } from "../../lib/message-meta";
import { ConversationStatusButton } from "../conversation-status-button";
import { LanguageBadge } from "../language-badge";
import { StatusRail } from "../status-rail";

export const ConversationHeader = ({
	status,
	language,
	waitMs,
	isUpdatingStatus,
	onToggleStatus,
	onCopyTranscript,
}: {
	status?: Doc<"conversations">["status"];
	language?: string | null;
	waitMs: number | null;
	isUpdatingStatus: boolean;
	onToggleStatus: () => void;
	onCopyTranscript: () => void;
}) => (
	<header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface-1 px-3 py-2">
		<Button aria-label="Conversation options" size="icon-sm" variant="ghost">
			<MoreHorizontalIcon />
		</Button>
		<div className="flex flex-wrap items-center justify-end gap-2">
			{waitMs !== null && (
				<span className="hidden items-center gap-1 text-[11px] tabular-nums text-ink-subtle md:flex">
					<ClockIcon aria-hidden="true" className="size-3.5" />
					First reply in {formatWaitTime(waitMs)}
				</span>
			)}
			<LanguageBadge language={language} />
			{status ? (
				<>
					<StatusRail status={status} />
					<ConversationStatusButton
						disabled={isUpdatingStatus}
						onclick={onToggleStatus}
						status={status}
					/>
					<Button
						aria-label="Copy transcript"
						onClick={onCopyTranscript}
						size="icon-sm"
						variant="ghost"
					>
						<CopyIcon />
					</Button>
				</>
			) : (
				<Skeleton className="h-6 w-24 rounded-md" />
			)}
		</div>
	</header>
);
