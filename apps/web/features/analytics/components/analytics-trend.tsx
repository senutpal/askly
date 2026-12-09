"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";

import { formatCount, formatLongDay, formatShortDay } from "../lib/format";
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
	const [activeIndex, setActiveIndex] = useState<number | null>(null);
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
	const activePoint = activeIndex === null ? null : series[activeIndex];
	const activeX =
		activeIndex === null ? 0 : PADDING.left + step * (activeIndex + 0.5);
	const tooltipLeft = Math.min(88, Math.max(12, (activeX / WIDTH) * 100));
	const pointerIndex = (event: PointerEvent<HTMLDivElement>) => {
		const bounds = event.currentTarget.getBoundingClientRect();
		const x = ((event.clientX - bounds.left) / bounds.width) * WIDTH;
		const index = Math.floor((x - PADDING.left) / step);
		return index >= 0 && index < series.length ? index : null;
	};
	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (series.length === 0) return;
		if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
		event.preventDefault();
		const direction = event.key === "ArrowRight" ? 1 : -1;
		setActiveIndex((current) => {
			const base = current ?? series.length - 1;
			return Math.min(series.length - 1, Math.max(0, base + direction));
		});
	};

	return (
		<section className="rounded-lg border border-hairline bg-surface-1 p-5 sm:p-6">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div>
					<h2 className="text-sm font-medium text-foreground">Daily volume</h2>
					<p className="mt-0.5 text-xs text-ink-subtle">
						Visitor messages and AI answers per UTC day.
					</p>
				</div>
				<div className="flex items-center gap-4 text-xs text-ink-subtle">
					<span className="flex items-center gap-1.5">
						<span className="h-0.5 w-4 rounded-full bg-primary" />
						Answers
					</span>
					<span className="flex items-center gap-1.5">
						<span className="size-2 rounded-[2px] bg-hairline-strong" />
						Messages
					</span>
				</div>
			</div>

			{hasData ? (
				<div
					className="relative mt-4 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
					role="slider"
					aria-label="Daily volume by day"
					aria-valuemin={0}
					aria-valuemax={Math.max(0, series.length - 1)}
					aria-valuenow={activeIndex ?? 0}
					aria-valuetext={
						activePoint
							? `${formatLongDay(activePoint.day)}: ${formatCount(activePoint.answers)} answers, ${formatCount(activePoint.messages)} messages`
							: undefined
					}
					tabIndex={0}
					onBlur={() => setActiveIndex(null)}
					onFocus={() =>
						setActiveIndex((current) => current ?? series.length - 1)
					}
					onKeyDown={handleKeyDown}
					onPointerLeave={() => setActiveIndex(null)}
					onPointerMove={(event) => setActiveIndex(pointerIndex(event))}
				>
					<svg
						viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
						className="h-64 w-full"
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
										className="stroke-hairline"
										strokeWidth={1}
									/>
									<text
										x={PADDING.left - 10}
										y={y + 4}
										textAnchor="end"
										className="fill-ink-subtle font-mono text-[10px] tabular-nums"
									>
										{formatCount(Math.round(max * tick))}
									</text>
								</g>
							);
						})}

						{activeIndex === null ? null : (
							<line
								x1={activeX}
								x2={activeX}
								y1={PADDING.top}
								y2={PADDING.top + INNER_HEIGHT}
								className="stroke-hairline-strong"
								strokeWidth={1}
							/>
						)}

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
									className={`transition-colors ${
										activeIndex === index
											? "fill-ink-tertiary"
											: "fill-hairline-strong"
									}`}
								/>
							);
						})}

						<path
							d={linePath}
							fill="none"
							className="stroke-primary"
							strokeWidth={2}
							strokeLinejoin="round"
							strokeLinecap="round"
						/>

						{activePoint && activeIndex !== null ? (
							<circle
								cx={PADDING.left + step * (activeIndex + 0.5)}
								cy={scaleY(activePoint.answers)}
								r={3.5}
								className="fill-primary stroke-surface-1"
								strokeWidth={2}
							/>
						) : null}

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
									className="fill-ink-subtle font-mono text-[10px] tabular-nums"
								>
									{formatShortDay(point.day)}
								</text>
							);
						})}
					</svg>

					{activePoint && activeIndex !== null ? (
						<div
							className="pointer-events-none absolute top-2 z-10 w-40 -translate-x-1/2 rounded-md border border-hairline bg-surface-3 p-2.5 shadow-sm"
							style={{ left: `${tooltipLeft}%` }}
						>
							<p className="font-mono text-[11px] font-medium tabular-nums text-ink-subtle">
								{formatLongDay(activePoint.day)}
							</p>
							<div className="mt-1.5 space-y-1 text-xs tabular-nums">
								<div className="flex items-center justify-between gap-3">
									<span className="flex items-center gap-1.5 text-ink-subtle">
										<span className="size-1.5 rounded-full bg-primary" />
										Answers
									</span>
									<span className="font-medium text-foreground">
										{formatCount(activePoint.answers)}
									</span>
								</div>
								<div className="flex items-center justify-between gap-3">
									<span className="flex items-center gap-1.5 text-ink-subtle">
										<span className="size-1.5 rounded-sm bg-hairline-strong" />
										Messages
									</span>
									<span className="font-medium text-foreground">
										{formatCount(activePoint.messages)}
									</span>
								</div>
							</div>
						</div>
					) : null}
				</div>
			) : (
				<div className="mt-4 flex h-64 flex-col items-center justify-center text-center">
					<p className="text-sm font-medium text-foreground">
						No activity in this period
					</p>
					<p className="mt-1 max-w-sm text-xs text-ink-subtle">
						Trends appear as soon as visitors start asking questions.
					</p>
				</div>
			)}
		</section>
	);
};
