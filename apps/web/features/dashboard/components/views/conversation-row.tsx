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

export const ConversationRow = ({ data }: { data: ConversationRowData }) => {
	const statusConfig = {
		unresolved: {
			badge:
				"bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
			dot: "bg-amber-500",
			label: "Active",
		},
		escalated: {
			badge:
				"bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
			dot: "bg-rose-500",
			label: "Escalated",
		},
		resolved: {
			badge:
				"bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
			dot: "bg-emerald-500",
			label: "Resolved",
		},
	};

	const currentStatus = statusConfig[data.status] || statusConfig.unresolved;

	return (
		<Link
			href={`/conversations/${data._id}`}
			className="group flex items-center justify-between gap-4 rounded-2xl p-4 transition-all hover:bg-muted/50"
		>
			<div className="flex items-center gap-4 min-w-0">
				<div className="relative">
					<DiceBearAvatar seed={data.contactSession._id} size={40} />
					<div
						className={cn(
							"absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background",
							currentStatus.dot,
						)}
					/>
				</div>
				<div className="min-w-0">
					<div className="flex items-center gap-2">
						<span className="font-semibold text-sm truncate text-foreground group-hover:text-primary transition-colors">
							{data.contactSession.name}
						</span>
						<span className="text-xs text-muted-foreground/60 hidden sm:inline">
							•
						</span>
						<span className="text-xs text-muted-foreground truncate hidden sm:inline">
							{data.contactSession.email}
						</span>
					</div>
					<p className="truncate text-xs text-muted-foreground mt-0.5">
						{data.lastMessage?.text || "No messages yet"}
					</p>
				</div>
			</div>

			<div className="flex items-center gap-4 shrink-0">
				<div className="flex items-center gap-1.5 text-xs text-muted-foreground hidden md:flex">
					<Clock className="h-3.5 w-3.5" />
					<span>
						{formatDistanceToNow(data.lastMessage?.at || data._creationTime, {
							addSuffix: true,
						})}
					</span>
				</div>
				<div
					className={cn(
						"flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border",
						currentStatus.badge,
					)}
				>
					{currentStatus.label}
				</div>
			</div>
		</Link>
	);
};
