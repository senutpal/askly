import { cn } from "../lib/utils";
import { Button } from "./button";

interface InfiniteScrollTriggerProps {
	canLoadMore: boolean;
	isLoadingMore: boolean;
	onLoadMore: () => void;
	loadMoreText?: string;
	noMoreText?: string;
	className?: string;
	ref?: React.Ref<HTMLDivElement>;
}

export const InfiniteScrollTrigger = ({
	canLoadMore,
	isLoadingMore,
	onLoadMore,
	loadMoreText = "loadMore",
	noMoreText = "No more items",
	className,
	ref,
}: InfiniteScrollTriggerProps) => {
	let text = loadMoreText;
	if (isLoadingMore) {
		text = "Loading...";
	} else if (!canLoadMore) {
		text = noMoreText;
	}

	return (
		<div ref={ref} className={cn("flex w-full justify-center py-2", className)}>
			<Button
				disabled={!canLoadMore || isLoadingMore}
				onClick={onLoadMore}
				size="sm"
				variant="ghost"
			>
				{text}
			</Button>
		</div>
	);
};
