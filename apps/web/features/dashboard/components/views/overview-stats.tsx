"use client";

import { MessageSquare, Users, Zap } from "lucide-react";

type OverviewStats = {
	unresolved: number;
	escalated: number;
	resolved: number;
	total: number;
	approximate: boolean;
};

function StatCard({
	label,
	value,
	icon,
}: {
	label: string;
	value: string | number;
	icon: React.ReactNode;
}) {
	return (
		<div className="group relative overflow-hidden rounded-3xl border border-border/40 bg-card/50 p-6 transition-all hover:bg-card hover:shadow-lg">
			<div className="flex items-start justify-between">
				<div className="space-y-4">
					<div className="flex items-center gap-2 text-muted-foreground">
						{icon}
						<span className="text-sm font-medium">{label}</span>
					</div>
					<div className="flex items-baseline gap-2">
						<span className="text-4xl font-semibold tracking-tighter text-foreground">
							{value}
						</span>
					</div>
				</div>
				<div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted/50 text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
					{icon}
				</div>
			</div>
		</div>
	);
}

export const OverviewStats = ({
	stats,
	efficiency,
	approximateSuffix,
	isLoading,
}: {
	stats: OverviewStats;
	efficiency: number;
	approximateSuffix: string;
	isLoading: boolean;
}) => (
	<>
		{isLoading ? (
			[1, 2, 3].map((i) => (
				<div
					key={i}
					className="h-32 rounded-3xl bg-muted/50 animate-pulse md:col-span-4"
				/>
			))
		) : (
			<>
				<div className="md:col-span-4">
					<StatCard
						label="Active Inquiries"
						value={`${stats.unresolved}${approximateSuffix}`}
						icon={<MessageSquare className="h-4 w-4" />}
					/>
				</div>
				<div className="md:col-span-4">
					<StatCard
						label="Resolution Rate"
						value={`${stats.approximate ? "~" : ""}${efficiency}%`}
						icon={<Zap className="h-4 w-4" />}
					/>
				</div>
				<div className="md:col-span-4">
					<StatCard
						label="Escalations"
						value={`${stats.escalated}${approximateSuffix}`}
						icon={<Users className="h-4 w-4" />}
					/>
				</div>
			</>
		)}
	</>
);
