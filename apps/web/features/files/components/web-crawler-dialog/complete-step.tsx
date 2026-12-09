"use client";

import { AlertTriangleIcon, CheckCircleIcon } from "lucide-react";

export type ImportFailure = {
	url: string;
	error: string;
	title: string;
};

interface CompleteStepProps {
	successful: number;
	failed: number;
	failures?: ImportFailure[];
}

export const CompleteStep = ({
	successful,
	failed,
	failures,
}: CompleteStepProps) => {
	return (
		<div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-hairline bg-surface-1 px-6 py-8">
			<div className="rounded-full border border-hairline bg-surface-2 p-4 text-success">
				<CheckCircleIcon className="size-8" />
			</div>
			<div className="w-full max-w-md text-center">
				<p className="text-base font-semibold text-foreground">
					Import complete
				</p>
				<div className="mt-2 space-y-1 text-sm text-ink-subtle">
					<p className="tabular-nums">
						{successful} resource{successful !== 1 && "s"} imported successfully
					</p>
					{failed > 0 && (
						<p className="font-medium text-destructive tabular-nums">
							{failed} failed to import
						</p>
					)}
				</div>
				{failed > 0 && failures && failures.length > 0 && (
					<div className="mt-4 max-h-48 w-full overflow-y-auto rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-left">
						<p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-destructive">
							<AlertTriangleIcon className="size-3.5" />
							Failed URLs
						</p>
						<div className="space-y-2">
							{failures.map((f) => (
								<div
									key={f.url || f.title}
									className="border-b border-destructive/10 pb-1.5 text-xs last:border-b-0 last:pb-0"
								>
									<p
										className="truncate font-mono text-ink-subtle"
										title={f.url}
									>
										{f.url || f.title}
									</p>
									<p className="mt-0.5 text-[11px] text-destructive">
										{f.error}
									</p>
								</div>
							))}
						</div>
					</div>
				)}
			</div>
		</div>
	);
};
