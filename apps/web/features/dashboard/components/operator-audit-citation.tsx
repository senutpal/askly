"use client";

import { type AnswerCitation, Badge } from "@workspace/ui";

const formatTime = (timestamp: number | undefined): string =>
	typeof timestamp === "number" && timestamp > 0
		? new Date(timestamp).toLocaleString()
		: "unknown";

export const formatConfidence = (value: number | null | undefined): string =>
	typeof value === "number" && Number.isFinite(value)
		? value.toFixed(3)
		: "unknown";

export const OperatorAuditCitation = ({
	citation,
}: {
	citation: AnswerCitation;
}) => (
	<li className="flex flex-col gap-1 rounded-md border border-border p-2">
		<div className="flex flex-wrap items-baseline gap-1 font-medium">
			<span>{citation.title}</span>
			{citation.page && (
				<span className="text-muted-foreground">p. {citation.page}</span>
			)}
			{citation.sourceLinkHealth && (
				<Badge variant="secondary">{citation.sourceLinkHealth}</Badge>
			)}
		</div>
		<p className="text-muted-foreground">“{citation.snippet}”</p>
		<div className="grid grid-cols-2 gap-1 text-muted-foreground">
			<span>Retrieval confidence</span>
			<span className="font-mono">
				{formatConfidence(citation.confidence ?? null)}
			</span>
			<span>Retrieval score</span>
			<span className="font-mono">
				{typeof citation.score === "number" && Number.isFinite(citation.score)
					? citation.score.toFixed(3)
					: "unknown"}
			</span>
			<span>Source verified</span>
			<span>{formatTime(citation.sourceLastVerified)}</span>
		</div>
		{citation.url && (
			<a
				className="text-primary underline"
				href={citation.url}
				rel="noreferrer"
				target="_blank"
			>
				Open source
			</a>
		)}
	</li>
);
