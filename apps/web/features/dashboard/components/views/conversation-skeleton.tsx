"use client";

import { cn, Skeleton } from "@workspace/ui";

const skeletonWidths = ["w-48", "w-60", "w-72"];

const skeletonIds = [
	"skeleton-1",
	"skeleton-2",
	"skeleton-3",
	"skeleton-4",
	"skeleton-5",
	"skeleton-6",
	"skeleton-7",
	"skeleton-8",
];

const MessageRowSkeleton = ({ index }: { index: number }) => {
	const isFromCustomer = index % 2 === 1;

	return (
		<div
			className={cn(
				"flex w-full items-end gap-2 py-2 [&>div]:max-w-[80%]",
				isFromCustomer ? "flex-row-reverse justify-end" : "justify-end",
			)}
		>
			<Skeleton
				className={cn(
					"h-4 rounded bg-neutral-200 dark:bg-gray-600",
					skeletonWidths[index % skeletonWidths.length],
				)}
			/>
			{isFromCustomer && (
				<Skeleton className="size-8 rounded-full bg-neutral-200 dark:bg-gray-600" />
			)}
		</div>
	);
};

export const MessageSkeletons = () => (
	<>
		{skeletonIds.map((skeletonId, index) => (
			<MessageRowSkeleton index={index} key={skeletonId} />
		))}
	</>
);
