"use client";

export type Tone = "ok" | "warn" | "bad" | "muted";

export const tone: Record<Tone, { text: string; dot: string }> = {
	ok: { text: "text-success", dot: "bg-success" },
	warn: { text: "text-warning", dot: "bg-warning" },
	bad: { text: "text-error", dot: "bg-error" },
	muted: { text: "text-ink-subtle", dot: "bg-ink-tertiary" },
};

export const sectionPad = "px-4 py-4 sm:px-5";
export const rowBetween = "flex items-baseline justify-between gap-3";
export const labelText = "text-xs text-ink-subtle";
export const valueText = "font-mono text-xs tabular-nums text-ink-muted";
export const numText = "tabular-nums text-ink-muted";
export const tile =
	"rounded-md border border-hairline bg-surface-2 px-2.5 py-1.5";
export const chip =
	"inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px]";

export const SectionHeader = ({
	title,
	meta,
	tone: t,
}: {
	title: string;
	meta: string;
	tone: Tone;
}) => (
	<div className={rowBetween}>
		<h3 className="text-sm font-medium text-foreground">{title}</h3>
		<span
			className={`inline-flex items-center gap-1.5 text-xs ${tone[t].text}`}
		>
			<span className={`size-1.5 rounded-full ${tone[t].dot}`} />
			{meta}
		</span>
	</div>
);

export const DetailRow = ({
	label,
	value,
}: {
	label: string;
	value: string;
}) => (
	<div className="flex items-baseline justify-between gap-4 border-b border-hairline py-1.5 last:border-b-0">
		<span className={labelText}>{label}</span>
		<span className={`text-right ${valueText}`}>{value}</span>
	</div>
);

export const Meter = ({
	value,
	limit,
	tone: t,
}: {
	value: number;
	limit: number;
	tone: Tone;
}) => (
	<div className="flex items-center gap-2">
		<div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3">
			<div
				className={`h-full rounded-full ${tone[t].dot}`}
				style={{
					width: `${limit > 0 ? Math.min(100, Math.round((value / limit) * 100)) : 0}%`,
				}}
			/>
		</div>
		<span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-subtle">
			{Math.round(value)}/{limit}
		</span>
	</div>
);
