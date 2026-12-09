"use client";

import { api } from "@workspace/backend/api";
import type { Doc } from "@workspace/backend/types";
import {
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
import { LanguageBadge } from "./language-badge";

const statusDotClass = {
	unresolved: "bg-warning",
	escalated: "bg-error",
	resolved: "bg-success",
} as const;

export const ConversationsPanel = () => {
	const statusFilter = useAtomValue(statusFilterAtom);
	const setStatusFilter = useSetAtom(statusFilterAtom);

	const pathname = usePathname();
	const convex = useConvex();
	const stats = useQuery(api.private.conversations.getStats);
	const countLabel = (count: number | undefined) =>
		count === undefined ? "" : ` (${count})`;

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
		<div className="flex h-full w-full flex-col bg-canvas text-foreground">
			<div className="shrink-0 border-b border-hairline bg-surface-1 p-2">
				<Select
					defaultValue="all"
					onValueChange={(value) =>
						setStatusFilter(value as Doc<"conversations">["status"] | "all")
					}
					value={statusFilter}
				>
					<SelectTrigger className="h-8 w-full border border-hairline bg-surface-1 px-2.5 text-xs text-ink-muted shadow-none hover:border-hairline-strong hover:bg-surface-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
						<SelectValue placeholder="Filter conversations" />
					</SelectTrigger>
					<SelectContent
						align="start"
						className="min-w-(--radix-select-trigger-width) border-hairline"
					>
						<SelectItem value="all">
							<div className="flex items-center gap-2">
								<ListIcon className="size-4 text-ink-subtle" />
								<span className="tabular-nums">
									All{countLabel(stats?.total)}
								</span>
							</div>
						</SelectItem>
						<SelectItem value="escalated">
							<div className="flex items-center gap-2">
								<ArrowUpIcon className="size-4 text-ink-subtle" />
								<span className="tabular-nums">
									Escalated{countLabel(stats?.escalated)}
								</span>
							</div>
						</SelectItem>
						<SelectItem value="unresolved">
							<div className="flex items-center gap-2">
								<ArrowRightIcon className="size-4 text-ink-subtle" />
								<span className="tabular-nums">
									Unresolved{countLabel(stats?.unresolved)}
								</span>
							</div>
						</SelectItem>
						<SelectItem value="resolved">
							<div className="flex items-center gap-2">
								<CheckIcon className="size-4 text-ink-subtle" />
								<span className="tabular-nums">
									Resolved{countLabel(stats?.resolved)}
								</span>
							</div>
						</SelectItem>
					</SelectContent>
				</Select>
			</div>
			{isLoadingFirstPage ? (
				<SkeletonConversations />
			) : (
				<ScrollArea className="min-h-0 flex-1">
					<div className="flex w-full flex-1 flex-col text-sm">
						{conversations.results.map((conversation) => {
							const isLastMessageFromOperator =
								conversation.lastMessage?.role !== "user";
							const isActive =
								pathname === `/conversations/${conversation._id}`;

							return (
								<Link
									key={conversation._id}
									className={cn(
										"group relative flex cursor-pointer items-start gap-3 border-b border-hairline py-3.5 pl-4 pr-3 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50",
										isActive &&
											"bg-surface-1 ring-1 ring-hairline-strong ring-inset",
									)}
									href={`/conversations/${conversation._id}`}
									onPointerEnter={() => handlePrefetch(conversation)}
									onFocus={() => handlePrefetch(conversation)}
								>
									<span
										aria-hidden="true"
										className={cn(
											"absolute left-0 top-1/2 h-8 w-0.5 -translate-y-1/2 rounded-full bg-primary transition-opacity",
											isActive ? "opacity-100" : "opacity-0",
										)}
									/>
									<DiceBearAvatar
										seed={conversation.contactSession._id}
										size={36}
										className="shrink-0"
									/>
									<div className="min-w-0 flex-1">
										<div className="flex w-full items-center gap-2">
											<span className="truncate text-[13px] font-medium text-foreground">
												{conversation.contactSession.name}
											</span>
											<LanguageBadge
												className="hidden lg:inline-flex"
												language={
													conversation.contactSession.metadata?.language
												}
											/>
											<span className="ml-auto shrink-0 text-[11px] tabular-nums text-ink-subtle">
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
													<CornerUpLeftIcon
														aria-hidden="true"
														className="size-3 shrink-0 text-ink-subtle"
													/>
												)}
												<span
													className={cn(
														"line-clamp-1 text-xs text-ink-subtle",
														!isLastMessageFromOperator &&
															"font-medium text-ink-muted",
													)}
												>
													{conversation.lastMessage?.text}
												</span>
											</div>
											<span
												aria-label={conversation.status}
												className={cn(
													"size-2 shrink-0 rounded-full",
													statusDotClass[conversation.status],
												)}
												role="img"
											/>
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
		<div className="flex min-h-0 flex-1 flex-col overflow-auto">
			<div className="w-full text-sm">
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
						className="flex items-start gap-3 border-b border-hairline py-3.5 pl-4 pr-3"
						key={skeletonId}
					>
						<Skeleton className="size-9 shrink-0 rounded-full" />
						<div className="min-w-0 flex-1">
							<div className="flex w-full items-center gap-2">
								<Skeleton className="h-3.5 w-24" />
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
	);
};
