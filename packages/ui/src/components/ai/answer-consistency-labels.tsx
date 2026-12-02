"use client";

import type { AnswerConsistency } from "./grounded-answer";

export const formatVerified = (timestamp: number): string =>
	timestamp > 0 ? new Date(timestamp).toLocaleString() : "unknown";

export const AnswerConsistencyLabels = ({
	consistency,
}: {
	consistency: AnswerConsistency;
}) => {
	const { sourceLinkHealth } = consistency;
	const shortFingerprint = consistency.answerFingerprint.slice(0, 12);
	return (
		<div className="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
			<span
				className="rounded border border-border px-1.5 py-0.5 font-mono"
				title={`Answer fingerprint v${consistency.fingerprintVersion}: ${consistency.answerFingerprint}`}
			>
				Fingerprint {shortFingerprint}
			</span>
			<span className="rounded border border-border px-1.5 py-0.5">
				Last verified {formatVerified(consistency.lastVerified)}
			</span>
			{consistency.conflictDetected ? (
				<span
					className="rounded border border-destructive/40 bg-destructive/10 px-1.5 py-0.5 font-medium text-destructive"
					title={consistency.conflicts.map((c) => c.detail).join("\n")}
				>
					Conflict detected ({consistency.conflicts.length})
				</span>
			) : (
				<span className="rounded border border-border px-1.5 py-0.5">
					No conflicts
				</span>
			)}
			{sourceLinkHealth.broken > 0 && (
				<span className="rounded border border-destructive/40 bg-destructive/10 px-1.5 py-0.5 font-medium text-destructive">
					{sourceLinkHealth.broken} source link
					{sourceLinkHealth.broken === 1 ? "" : "s"} broken
				</span>
			)}
		</div>
	);
};
