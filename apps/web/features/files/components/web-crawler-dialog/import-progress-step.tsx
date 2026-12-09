"use client";

import { Loader2Icon } from "lucide-react";

interface ImportProgressStepProps {
	current: number;
	total: number;
}

export const ImportProgressStep = ({
	current,
	total,
}: ImportProgressStepProps) => {
	const percent =
		total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;

	return (
		<div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-hairline bg-surface-1 px-6 py-10">
			<div className="flex size-12 items-center justify-center rounded-full border border-hairline bg-surface-2 text-primary">
				<Loader2Icon className="size-6 animate-spin" />
			</div>
			<div className="w-full max-w-xs space-y-3 text-center">
				<p aria-live="polite" className="text-sm font-medium tabular-nums">
					Importing {current} of {total} ({percent}%)
				</p>
				<div
					aria-label="Import progress"
					aria-valuemax={total}
					aria-valuemin={0}
					aria-valuenow={current}
					className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3"
					role="progressbar"
				>
					<div
						className="h-full rounded-full bg-primary transition-[width] duration-300"
						style={{ width: `${percent}%` }}
					/>
				</div>
				<p className="text-xs text-ink-subtle">
					Extracting text and generating embeddings
				</p>
			</div>
		</div>
	);
};
