"use client";

import { type AnswerCitation, Badge, cn } from "@workspace/ui";

const formatTime = (timestamp: number | undefined): string =>
	typeof timestamp === "number" && timestamp > 0
		? new Date(timestamp).toLocaleString()
		: "unknown";

export const formatConfidence = (value: number | null | undefined): string =>
	typeof value === "number" && Number.isFinite(value)
		? value.toFixed(3)
		: "unknown";

const healthMeta = {
	ok: { label: "Verified", tone: "bg-success" },
	broken: { label: "Link broken", tone: "bg-error" },
	unknown: { label: "Unverified", tone: "bg-ink-tertiary" },
	"no-link": { label: "No link", tone: "bg-ink-tertiary" },
} as const;

export const OperatorAuditCitation = ({
	citation,
}: {
	citation: AnswerCitation;
}) => {
	const health = citation.sourceLinkHealth
		? healthMeta[citation.sourceLinkHealth]
		: null;

	return (
		<li className="flex flex-col gap-2 rounded-md border border-hairline bg-surface-1 p-3">
			<div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
				<span className="text-sm font-medium text-foreground">
					{citation.title}
				</span>
				{citation.page && (
					<span className="font-mono text-xs tabular-nums text-ink-subtle">
						p. {citation.page}
					</span>
				)}
				{health && (
					<Badge className="gap-1.5 font-medium" variant="secondary">
						<span
							aria-hidden="true"
							className={cn("size-1.5 rounded-full", health.tone)}
						/>
						{health.label}
					</Badge>
				)}
			</div>
			<p className="whitespace-pre-wrap text-xs leading-5 text-ink-muted">
				“{citation.snippet}”
			</p>
			<div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 text-xs">
				<span className="text-ink-subtle">Retrieval confidence</span>
				<span className="text-right font-mono tabular-nums text-ink-muted">
					{formatConfidence(citation.confidence ?? null)}
				</span>
				<span className="text-ink-subtle">Retrieval score</span>
				<span className="text-right font-mono tabular-nums text-ink-muted">
					{typeof citation.score === "number" && Number.isFinite(citation.score)
						? citation.score.toFixed(3)
						: "unknown"}
				</span>
				<span className="text-ink-subtle">Last verified</span>
				<span className="text-right tabular-nums text-ink-muted">
					{formatTime(citation.sourceLastVerified)}
				</span>
			</div>
			{citation.url && (
				<a
					className="inline-flex w-fit items-center rounded-sm text-xs font-medium text-link-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1"
					href={citation.url}
					rel="noreferrer"
					target="_blank"
				>
					Open source
				</a>
			)}
		</li>
	);
};
