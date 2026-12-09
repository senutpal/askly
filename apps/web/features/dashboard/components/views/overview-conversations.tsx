"use client";

import Link from "next/link";

import { ConversationRow, type ConversationRowData } from "./conversation-row";

type ConversationsData = {
	page: ConversationRowData[];
};

const linkClass =
	"inline-flex items-center rounded-sm text-xs font-medium text-link-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1";

export const OverviewConversations = ({
	conversations,
}: {
	conversations: ConversationsData | undefined;
}) => (
	<section className="rounded-lg border border-hairline bg-surface-1">
		<div className="flex items-center justify-between gap-4 border-b border-hairline px-4 py-3">
			<h2 className="text-sm font-medium text-foreground">Conversations</h2>
			<Link href="/conversations" className={linkClass}>
				View all
			</Link>
		</div>

		<div className="p-2">
			{conversations === undefined ? (
				<div className="flex flex-col gap-1">
					{[1, 2, 3].map((i) => (
						<div
							key={i}
							className="h-16 animate-pulse rounded-md bg-surface-2"
						/>
					))}
				</div>
			) : conversations.page.length === 0 ? (
				<div className="flex h-48 flex-col items-center justify-center gap-1 px-4 text-center">
					<p className="text-sm font-medium text-foreground">
						No active conversations
					</p>
					<p className="text-xs text-ink-subtle">
						New customer sessions will appear here.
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
	</section>
);
