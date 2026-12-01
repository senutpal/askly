"use client";

import { formatCount, formatShortDay } from "../lib/format";
import type { AnalyticsSeriesPoint } from "../types";

const WIDTH = 800;
const HEIGHT = 260;
const PADDING = { top: 20, right: 16, bottom: 34, left: 52 };
const INNER_WIDTH = WIDTH - PADDING.left - PADDING.right;
const INNER_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom;

const labelIndices = (count: number) => {
	if (count <= 1) return [0];
	return Array.from(
		new Set([0, Math.floor((count - 1) / 2), count - 1]),
	).filter((index) => index >= 0);
};

export const AnalyticsTrend = ({
	series,
}: {
	series: AnalyticsSeriesPoint[];
}) => {
	const hasData = series.some(
		(point) => point.messages > 0 || point.answers > 0,
	);
	const max = Math.max(
		1,
		...series.map((point) => Math.max(point.messages, point.answers)),
	);
	const step = series.length > 0 ? INNER_WIDTH / series.length : INNER_WIDTH;
	const barWidth = Math.max(2, Math.min(18, step * 0.55));
	const scaleY = (value: number) =>
		PADDING.top + INNER_HEIGHT - (value / max) * INNER_HEIGHT;
	const linePath = series
		.map((point, index) => {
			const x = PADDING.left + step * (index + 0.5);
			return `${index === 0 ? "M" : "L"} ${x} ${scaleY(point.answers)}`;
		})
		.join(" ");
	const ticks = [0, 0.5, 1];

	return (
		<section className="rounded-3xl border border-border/40 bg-card/50 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h2 className="font-semibold tracking-tight">Daily volume</h2>
					<p className="text-xs text-muted-foreground">
						Visitor messages and AI answers per UTC day.
					</p>
				</div>
				<div className="flex items-center gap-4 text-xs text-muted-foreground">
					<span className="flex items-center gap-2">
						<span className="h-2.5 w-2.5 rounded-sm bg-blue-500/50" />
						Messages
					</span>
					<span className="flex items-center gap-2">
						<span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
						Answers
					</span>
				</div>
			</div>

			{hasData ? (
				<svg
					viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
					className="mt-4 h-64 w-full"
					role="img"
					aria-label="Daily visitor messages and AI answers"
				>
					{ticks.map((tick) => {
						const y = scaleY(max * tick);
						return (
							<g key={tick}>
								<line
									x1={PADDING.left}
									x2={WIDTH - PADDING.right}
									y1={y}
									y2={y}
									className="stroke-border"
									strokeDasharray="4 6"
								/>
								<text
									x={PADDING.left - 10}
									y={y + 4}
									textAnchor="end"
									className="fill-muted-foreground text-[10px]"
								>
									{formatCount(Math.round(max * tick))}
								</text>
							</g>
						);
					})}

					{series.map((point, index) => {
						const x = PADDING.left + step * (index + 0.5) - barWidth / 2;
						const y = scaleY(point.messages);
						return (
							<rect
								key={point.day}
								x={x}
								y={y}
								width={barWidth}
								height={PADDING.top + INNER_HEIGHT - y}
								rx={Math.min(3, barWidth / 2)}
								className="fill-blue-500/40"
							/>
						);
					})}

					<path
						d={linePath}
						fill="none"
						className="stroke-emerald-500"
						strokeWidth={2}
						strokeLinejoin="round"
						strokeLinecap="round"
					/>

					{labelIndices(series.length).map((index) => {
						const point = series[index];
						if (!point) return null;
						const x = PADDING.left + step * (index + 0.5);
						return (
							<text
								key={point.day}
								x={x}
								y={HEIGHT - 10}
								textAnchor="middle"
								className="fill-muted-foreground text-[10px]"
							>
								{formatShortDay(point.day)}
							</text>
						);
					})}
				</svg>
			) : (
				<div className="flex h-64 flex-col items-center justify-center text-center">
					<p className="text-sm font-medium">No activity in this period</p>
					<p className="mt-1 max-w-sm text-xs text-muted-foreground">
						Trends appear as soon as visitors start asking questions.
					</p>
				</div>
			)}
		</section>
	);
};
