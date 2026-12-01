"use client";

import { api } from "@workspace/backend/api";
import type { Doc } from "@workspace/backend/types";
import {
	ConversationStatusIcon,
	cn,
	DiceBearAvatar,
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	InfiniteScrollTrigger,
	ScrollArea,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Skeleton,
	useInfiniteScroll,
} from "@workspace/ui";
import { useConvex } from "convex/react";
import { usePaginatedQuery, useQuery } from "convex-helpers/react/cache/hooks";
import { formatDistanceToNow } from "date-fns";
import { useAtomValue, useSetAtom } from "jotai/react";
import {
	ArrowRightIcon,
	ArrowUpIcon,
	CheckIcon,
	CornerUpLeftIcon,
	ListIcon,
	MessageSquareIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback } from "react";
import { statusFilterAtom } from "../atoms";
import { LanguageBadge } from "../language-badge";

export const ConversationsPanel = () => {
	const statusFilter = useAtomValue(statusFilterAtom);
	const setStatusFilter = useSetAtom(statusFilterAtom);

	const pathname = usePathname();
	const convex = useConvex();
	const stats = useQuery(api.private.conversations.getStats);
	const countLabel = (count: number | undefined) =>
		count === undefined ? "" : ` (${count}${stats?.approximate ? "+" : ""})`;

	const handlePrefetch = useCallback(
		(conv: (typeof conversations.results)[number]) => {
			convex.prewarmQuery({
				query: api.private.conversations.getOne,
				args: { conversationId: conv._id },
			});
			if (conv.threadId) {
				convex.prewarmQuery({
					query: api.private.messages.getMany,
					args: {
						threadId: conv.threadId,
						paginationOpts: { numItems: 10, cursor: null },
					},
				});
			}
		},
		[convex],
	);

	const conversations = usePaginatedQuery(
		api.private.conversations.getMany,
		{
			status: statusFilter === "all" ? undefined : statusFilter,
		},
		{
			initialNumItems: 20,
		},
	);

	const {
		topElementRef,
		isLoadingFirstPage,
		handleLoadMore,
		canLoadMore,
		isLoadingMore,
	} = useInfiniteScroll({
		status: conversations.status,
		loadMore: conversations.loadMore,
		loadSize: 10,
	});

	return (
		<div className="flex h-full w-full flex-col bg-background text-sidebar-foreground">
			<div className="flex flex-col gap-3.5 border-b border-gray-200 dark:border-gray-700 p-2">
				<Select
					defaultValue="all"
					onValueChange={(value) =>
						setStatusFilter(value as Doc<"conversations">["status"] | "all")
					}
					value={statusFilter}
				>
					<SelectTrigger className="h-8 border-none px-1.5 shadow-none ring-0 hover:bg-accent hover:text-accent-foreground focus-visible:ring-0">
						<SelectValue placeholder="Filter conversations" />
					</SelectTrigger>
					<SelectContent className="left-8 top-2 shadow-2xl">
						<SelectItem value="all">
							<div className="flex items-center gap-2">
								<ListIcon className="size-4" />
								<span>All{countLabel(stats?.total)}</span>
							</div>
						</SelectItem>
						<SelectItem value="escalated">
							<div className="flex items-center gap-2">
								<ArrowUpIcon className="size-4" />
								<span>Escalated{countLabel(stats?.escalated)}</span>
							</div>
						</SelectItem>
						<SelectItem value="unresolved">
							<div className="flex items-center gap-2">
								<ArrowRightIcon className="size-4" />
								<span>Unresolved{countLabel(stats?.unresolved)}</span>
							</div>
						</SelectItem>
						<SelectItem value="resolved">
							<div className="flex items-center gap-2">
								<CheckIcon className="size-4" />
								<span>Resolved{countLabel(stats?.resolved)}</span>
							</div>
						</SelectItem>
					</SelectContent>
				</Select>
			</div>
			{isLoadingFirstPage ? (
				<SkeletonConversations />
			) : (
				<ScrollArea className="max-h-[calc(100vh-53px)]">
					<div className="flex w-full flex-1 flex-col text-sm">
						{conversations.results.map((conversation) => {
							const isLastMessageFromOperator =
								conversation.lastMessage?.role !== "user";

							return (
								<Link
									key={conversation._id}
									className={cn(
										"relative flex cursor-pointer items-start gap-3 border-b border-gray-200 dark:border-gray-700 p-4 py-4 text-sm leading-tight hover:bg-accent hover:text-accent-foreground",
										pathname === `/conversations/${conversation._id}` &&
											"bg-accent text-accent-foreground",
									)}
									href={`/conversations/${conversation._id}`}
									onPointerEnter={() => handlePrefetch(conversation)}
									onFocus={() => handlePrefetch(conversation)}
								>
									<div
										className={cn(
											"-translate-y-1/2 absolute left-0 top-1/2 h-[64%] w-1  rounded-r-full bg-neutral-300 opacity-0 transition-opacity",
											pathname === `/conversations/${conversation._id}` &&
												"opacity-100",
										)}
									/>
									<DiceBearAvatar
										seed={conversation.contactSession._id}
										size={45}
										className="shrink-0"
									/>
									<div className="flex-1">
										<div className="flex w-full items-center gap-2">
											<span className="truncate font-medium">
												{conversation.contactSession.name}
											</span>
											<LanguageBadge
												className="hidden lg:inline-flex"
												language={
													conversation.contactSession.metadata?.language
												}
											/>
											<span className="ml-auto shrink-0 text-xs text-muted-foreground">
												{formatDistanceToNow(
													conversation.lastMessage?.at ??
														conversation._creationTime,
													{ addSuffix: true },
												)}
											</span>
										</div>
										<div className="mt-1 flex items-center justify-between gap-2">
											<div className="flex w-0 grow items-center gap-1">
												{isLastMessageFromOperator && (
													<CornerUpLeftIcon className="size-3 shrink-0 text-muted-foreground" />
												)}
												<span
													className={cn(
														"line-clamp-1 text-xs text-muted-foreground",
														!isLastMessageFromOperator &&
															"font-medium text-black",
													)}
												>
													{conversation.lastMessage?.text}
												</span>
											</div>
											<ConversationStatusIcon status={conversation.status} />
										</div>
									</div>
								</Link>
							);
						})}

						{conversations.results.length === 0 && (
							<Empty className="m-4 border-0">
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<MessageSquareIcon />
									</EmptyMedia>
									<EmptyTitle>No conversations yet</EmptyTitle>
									<EmptyDescription>
										New chats from your widget will appear here.
									</EmptyDescription>
								</EmptyHeader>
							</Empty>
						)}

						<InfiniteScrollTrigger
							canLoadMore={canLoadMore}
							isLoadingMore={isLoadingMore}
							onLoadMore={handleLoadMore}
							ref={topElementRef}
						/>
					</div>
				</ScrollArea>
			)}
		</div>
	);
};

export const SkeletonConversations = () => {
	return (
		<div className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto">
			<div className="relative flex w-full min-w-0 flex-col p-2">
				<div className="w-full space-y-2 text-sm">
					<div>
						{[
							"skeleton-1",
							"skeleton-2",
							"skeleton-3",
							"skeleton-4",
							"skeleton-5",
							"skeleton-6",
							"skeleton-7",
							"skeleton-8",
						].map((skeletonId) => (
							<div
								className="flex items-start gap-3 rounded-lg p-4"
								key={skeletonId}
							>
								<Skeleton className="h-10 w-10 shrink-0 rounded-full" />
								<div className="min-w-0 flex-1">
									<div className="flex w-full items-center gap-2">
										<Skeleton className="h-4 w-24 " />
										<Skeleton className="ml-auto h-3 w-12 shrink-0" />
									</div>
									<div className="mt-2">
										<Skeleton className="h-3 w-full" />
									</div>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
};
