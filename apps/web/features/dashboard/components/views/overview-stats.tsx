"use client";

type OverviewStats = {
	unresolved: number;
	escalated: number;
	resolved: number;
	total: number;
};

const StatCard = ({
	label,
	value,
	context,
}: {
	label: string;
	value: string | number;
	context: string;
}) => (
	<div className="flex h-full flex-col justify-between gap-6 rounded-lg border border-hairline bg-surface-1 p-5">
		<p className="text-xs font-medium text-ink-subtle">{label}</p>
		<div>
			<p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
				{value}
			</p>
			<p className="mt-1 text-xs text-ink-subtle">{context}</p>
		</div>
	</div>
);

export const OverviewStats = ({
	stats,
	efficiency,
	isLoading,
}: {
	stats: OverviewStats;
	efficiency: number;
	isLoading: boolean;
}) => {
	const activeContext =
		stats.total > 0
			? `${stats.unresolved} of ${stats.total} open`
			: "No conversations yet";
	const resolutionContext =
		stats.total > 0
			? `${stats.resolved} of ${stats.total} resolved`
			: "No conversations yet";
	const escalationContext =
		stats.escalated > 0
			? `${stats.escalated} awaiting an operator`
			: "No open escalations";

	return (
		<>
			{isLoading ? (
				[1, 2, 3].map((i) => (
					<div
						key={i}
						className="h-32 animate-pulse rounded-lg bg-surface-2 md:col-span-4"
					/>
				))
			) : (
				<>
					<div className="md:col-span-4">
						<StatCard
							label="Active inquiries"
							value={stats.unresolved}
							context={activeContext}
						/>
					</div>
					<div className="md:col-span-4">
						<StatCard
							label="Resolution rate"
							value={`${efficiency}%`}
							context={resolutionContext}
						/>
					</div>
					<div className="md:col-span-4">
						<StatCard
							label="Escalations"
							value={stats.escalated}
							context={escalationContext}
						/>
					</div>
				</>
			)}
		</>
	);
};
