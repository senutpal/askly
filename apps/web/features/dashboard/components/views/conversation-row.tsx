"use client";

import type { Doc, Id } from "@workspace/backend/types";
import { DiceBearAvatar } from "@workspace/ui";
import { cn } from "@workspace/ui/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { Clock } from "lucide-react";
import Link from "next/link";

export type ConversationRowData = {
	_id: Id<"conversations">;
	_creationTime: number;
	contactSession: {
		_id: Id<"contactSessions">;
		name: string;
		email: string;
	};
	status: Doc<"conversations">["status"];
	lastMessage?: { text: string; role: string; at: number } | null;
};

const statusConfig = {
	unresolved: {
		dot: "bg-warning",
		label: "Active",
	},
	escalated: {
		dot: "bg-error",
		label: "Escalated",
	},
	resolved: {
		dot: "bg-success",
		label: "Resolved",
	},
} as const;

export const ConversationRow = ({ data }: { data: ConversationRowData }) => {
	const currentStatus = statusConfig[data.status];

	return (
		<Link
			className="group flex items-center justify-between gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50"
			href={`/conversations/${data._id}`}
		>
			<div className="flex min-w-0 items-center gap-3">
				<div className="relative shrink-0">
					<DiceBearAvatar seed={data.contactSession._id} size={36} />
					<span
						aria-hidden="true"
						className={cn(
							"absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-surface-1",
							currentStatus.dot,
						)}
					/>
				</div>
				<div className="min-w-0">
					<div className="flex min-w-0 items-center gap-2">
						<span className="truncate text-sm font-medium text-foreground">
							{data.contactSession.name}
						</span>
						<span className="hidden truncate text-[11px] text-ink-subtle sm:inline">
							{data.contactSession.email}
						</span>
					</div>
					<p className="mt-0.5 truncate text-xs text-ink-subtle">
						{data.lastMessage?.text || "No messages yet"}
					</p>
				</div>
			</div>

			<div className="flex shrink-0 items-center gap-3">
				<div className="hidden items-center gap-1.5 text-[11px] tabular-nums text-ink-subtle md:flex">
					<Clock aria-hidden="true" className="size-3.5" />
					<span>
						{formatDistanceToNow(data.lastMessage?.at || data._creationTime, {
							addSuffix: true,
						})}
					</span>
				</div>
				<span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
					<span
						aria-hidden="true"
						className={cn("size-1.5 rounded-full", currentStatus.dot)}
					/>
					{currentStatus.label}
				</span>
			</div>
		</Link>
	);
};
