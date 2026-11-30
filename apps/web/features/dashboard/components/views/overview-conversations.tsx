"use client";

import { ArrowUpRight, MessageSquare, Sparkles } from "lucide-react";
import Link from "next/link";

import { ConversationRow, type ConversationRowData } from "./conversation-row";

type ConversationsData = {
	page: ConversationRowData[];
};

export const OverviewConversations = ({
	conversations,
}: {
	conversations: ConversationsData | undefined;
}) => (
	<div className="group relative overflow-hidden rounded-3xl border border-border/40 bg-card/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
		<div className="flex items-center justify-between border-b border-border/40 p-6">
			<div className="flex items-center gap-4">
				<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
					<MessageSquare className="h-4 w-4" />
				</div>
				<h2 className="font-semibold tracking-tight">Conversations</h2>
			</div>
			<Link
				href="/conversations"
				className="flex items-center text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
			>
				View All <ArrowUpRight className="ml-1 h-3 w-3" />
			</Link>
		</div>

		<div className="p-2">
			{conversations === undefined ? (
				<div className="flex flex-col gap-2 p-2">
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className="h-16 rounded-2xl bg-muted/50 animate-pulse"
						/>
					))}
				</div>
			) : conversations.page.length === 0 ? (
				<div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
					<div className="rounded-full bg-muted p-4">
						<Sparkles className="h-6 w-6 text-muted-foreground/50" />
					</div>
					<p className="text-sm text-muted-foreground">
						All caught up. No active sessions.
					</p>
				</div>
			) : (
				<div className="flex flex-col gap-1">
					{conversations.page.map((conv) => (
						<ConversationRow key={conv._id} data={conv} />
					))}
				</div>
			)}
		</div>
	</div>
);
