import { Skeleton } from "@workspace/ui";

const STAT_KEYS = ["open", "escalated", "resolved", "total"];
const ROW_KEYS = ["row-a", "row-b", "row-c"];

const StatSkeleton = () => (
	<div className="rounded-xl border border-hairline bg-surface-1 p-5">
		<Skeleton className="h-3 w-24" />
		<Skeleton className="mt-4 h-8 w-16" />
	</div>
);

const PanelSkeleton = ({ rows }: { rows: number }) => (
	<div className="overflow-hidden rounded-xl border border-hairline bg-surface-1">
		<div className="flex items-center gap-3 border-b border-hairline px-5 py-4">
			<Skeleton className="size-7 rounded-md" />
			<Skeleton className="h-4 w-32" />
		</div>
		<div className="space-y-2 p-4">
			{Array.from({ length: rows }, (_, index) => (
				<Skeleton className="h-12 rounded-lg" key={ROW_KEYS[index]} />
			))}
		</div>
	</div>
);

export default function Loading() {
	return (
		<>
			<span className="sr-only">Loading dashboard</span>
			<div
				aria-hidden="true"
				className="min-h-screen w-full bg-canvas p-6 text-foreground sm:p-8 lg:p-10"
			>
				<div className="mx-auto max-w-[1400px]">
					<Skeleton className="h-8 w-48" />
					<Skeleton className="mt-2 h-4 w-72 max-w-full" />
					<div className="mt-8 grid gap-6 md:grid-cols-12">
						<div className="grid gap-4 md:col-span-12 sm:grid-cols-2 lg:grid-cols-4">
							{STAT_KEYS.map((statKey) => (
								<StatSkeleton key={statKey} />
							))}
						</div>
						<div className="flex flex-col gap-6 md:col-span-12 lg:col-span-8">
							{["conversations", "knowledge"].map((panelKey) => (
								<PanelSkeleton key={panelKey} rows={3} />
							))}
						</div>
						<div className="md:col-span-12 lg:col-span-4">
							<PanelSkeleton rows={2} />
						</div>
					</div>
				</div>
			</div>
		</>
	);
}
