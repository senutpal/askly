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
	<header className="flex items-center justify-between border-b bg-background border-gray-200 dark:border-gray-700 p-2.5">
		<Button size="sm" variant="ghost">
			<MoreHorizontalIcon />
		</Button>
		<div className="flex items-center gap-2">
			{waitMs !== null && (
				<span className="hidden items-center gap-1 text-xs text-muted-foreground md:flex">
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
						size="sm"
						variant="ghost"
					>
						<CopyIcon />
					</Button>
				</>
			) : (
				<Skeleton className="h-8 w-24 rounded-full" />
			)}
		</div>
	</header>
);
