"use client";

import { api } from "@workspace/backend/api";
import {
	Button,
	ConversationStatusIcon,
	InfiniteScrollTrigger,
	useInfiniteScroll,
} from "@workspace/ui";
import { usePaginatedQuery } from "convex/react";
import { formatDistanceToNow } from "date-fns";
import { useAtomValue, useSetAtom } from "jotai";
import { ArrowLeftIcon } from "lucide-react";
import {
	contactSessionIdAtomFamily,
	conversationIdAtom,
	organizationIdAtom,
	screenAtom,
} from "../../atoms/widget-atoms";
import { WidgetFooter } from "../widget-footer";
import { WidgetHeader } from "../widget-header";

export const WidgetInboxScreen = () => {
	const setScreen = useSetAtom(screenAtom);
	const setConversationId = useSetAtom(conversationIdAtom);

	const organizationId = useAtomValue(organizationIdAtom);
	const contactSessionId = useAtomValue(
		contactSessionIdAtomFamily(organizationId || ""),
	);

	const conversations = usePaginatedQuery(
		api.public.conversations.getMany,
		contactSessionId ? { contactSessionId } : "skip",
		{ initialNumItems: 20 },
	);
	const { topElementRef, handleLoadMore, canLoadMore, isLoadingMore } =
		useInfiniteScroll({
			status: conversations.status,
			loadMore: conversations.loadMore,
			loadSize: 10,
		});

	return (
		<div className="flex h-full flex-col bg-surface-1">
			<WidgetHeader className="px-4 py-4">
				<div className="flex items-center gap-x-3">
					<Button
						onClick={() => setScreen("selection")}
						variant="ghost"
						size="icon"
						type="button"
						aria-label="Back to options"
						className="size-10 rounded-full text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-2 hover:text-foreground"
					>
						<ArrowLeftIcon className="size-4" />
					</Button>
					<span className="text-base font-semibold text-foreground">Inbox</span>
				</div>
			</WidgetHeader>

			<div className="flex flex-1 flex-col overflow-y-auto bg-canvas">
				{conversations?.results.length === 0 && (
					<div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-muted-foreground animate-in fade-in duration-500">
						<div className="flex size-12 items-center justify-center rounded-full bg-surface-2">
							<ConversationStatusIcon
								status="resolved"
								className="size-6 text-ink-tertiary"
							/>
						</div>
						<p className="text-sm font-medium text-ink-subtle">
							No conversations yet
						</p>
					</div>
				)}
				{conversations?.results.length > 0 && (
					<div className="mt-3 flex flex-col gap-3 divide-y divide-hairline">
						{conversations?.results.map((conversation) => (
							<Button
								key={conversation._id}
								className="group ml-4 mr-4 flex h-auto flex-col gap-1 rounded-xl border border-hairline bg-surface-1 px-5 py-4 text-start transition-[background-color,border-color] duration-150 hover:bg-surface-2 active:bg-surface-3"
								onClick={() => {
									setConversationId(conversation._id);
									setScreen("chat");
								}}
								variant="ghost"
							>
								<div className="flex w-full items-center justify-between">
									<span className="text-xs font-medium text-ink-subtle">
										{formatDistanceToNow(new Date(conversation._creationTime), {
											addSuffix: true,
										})}
									</span>
									<ConversationStatusIcon
										status={conversation.status}
										className="size-3.5 text-ink-tertiary"
									/>
								</div>
								<p className="line-clamp-1 w-full text-sm font-medium text-foreground">
									{conversation.lastMessage?.text ?? "No messages yet"}
								</p>
							</Button>
						))}
					</div>
				)}
				<InfiniteScrollTrigger
					canLoadMore={canLoadMore}
					isLoadingMore={isLoadingMore}
					onLoadMore={handleLoadMore}
					ref={topElementRef}
				/>
			</div>

			<WidgetFooter />
		</div>
	);
};
