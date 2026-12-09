"use client";

import { useMemo } from "react";
import type { Options } from "react-markdown";
import { cn } from "../../lib/utils";
import { AnswerConsistencyLabels } from "./answer-consistency-labels";
import { AIResponse } from "./response";

export type SourceLinkHealth = "unknown" | "ok" | "broken" | "no-link";

export type AnswerCitation = {
	id: string;
	title: string;
	snippet: string;
	chunk?: string;
	score?: number;
	confidence?: number | null;
	page?: string;
	url?: string;
	sourceContentHash?: string;
	sourceEntryId?: string;
	sourceLastVerified?: number;
	sourceLinkHealth?: SourceLinkHealth;
};

export type AnswerConflictType =
	| "source_revision_conflict"
	| "source_duplicate_conflict"
	| "answer_conflict";

export type AnswerConflict = {
	type: AnswerConflictType;
	sources: string[];
	detail: string;
};

export type SourceLinkHealthSnapshot = {
	ok: number;
	broken: number;
	unknown: number;
	noLink: number;
};

export type AnswerConsistency = {
	answerFingerprint: string;
	fingerprintVersion: number;
	conflictDetected: boolean;
	conflicts: AnswerConflict[];
	lastVerified: number;
	sourceLinkHealth: SourceLinkHealthSnapshot;
};

type SourcePart = {
	type: string;
	sourceId?: string;
	title?: string;
	url?: string;
	providerMetadata?: Record<string, Record<string, unknown>>;
};

const asSourceLinkHealth = (value: unknown): SourceLinkHealth | undefined =>
	value === "ok" ||
	value === "broken" ||
	value === "unknown" ||
	value === "no-link"
		? value
		: undefined;

export const getAnswerCitations = (
	parts: readonly unknown[],
): AnswerCitation[] =>
	parts.flatMap((part) => {
		if (!part || typeof part !== "object") return [];
		const source = part as SourcePart;
		if (source.type !== "source-url" && source.type !== "source-document") {
			return [];
		}
		const metadata = source.providerMetadata?.askly ?? {};
		const snippet = metadata.snippet;
		if (typeof snippet !== "string") return [];
		const chunk = metadata.chunk;
		const score = asNumber(metadata.score);
		const confidence =
			metadata.confidence === null ? null : asNumber(metadata.confidence);
		const page = metadata.page;
		const sourceContentHash = metadata.sourceContentHash;
		const sourceEntryId = metadata.sourceEntryId;
		const sourceLastVerified = metadata.sourceLastVerified;
		const sourceLinkHealth = asSourceLinkHealth(metadata.sourceLinkHealth);
		return [
			{
				id: source.sourceId ?? source.url ?? source.title ?? "source",
				title: source.title ?? "Official document",
				snippet,
				...(typeof chunk === "string" ? { chunk } : {}),
				...(score !== undefined ? { score } : {}),
				...(confidence !== undefined
					? { confidence }
					: metadata.confidence === null
						? { confidence: null }
						: {}),
				...(typeof page === "string" || typeof page === "number"
					? { page: String(page) }
					: {}),
				...(source.url ? { url: source.url } : {}),
				...(typeof sourceContentHash === "string" ? { sourceContentHash } : {}),
				...(typeof sourceEntryId === "string" ? { sourceEntryId } : {}),
				...(typeof sourceLastVerified === "number"
					? { sourceLastVerified }
					: {}),
				...(sourceLinkHealth ? { sourceLinkHealth } : {}),
			},
		];
	});

const asNumber = (value: unknown): number | undefined =>
	typeof value === "number" && Number.isFinite(value) ? value : undefined;

const asConflicts = (value: unknown): AnswerConflict[] =>
	Array.isArray(value)
		? value.flatMap((item) => {
				if (!item || typeof item !== "object") return [];
				const conflict = item as Record<string, unknown>;
				if (typeof conflict.type !== "string") return [];
				return [
					{
						type: conflict.type as AnswerConflictType,
						sources: Array.isArray(conflict.sources)
							? conflict.sources.filter(
									(s): s is string => typeof s === "string",
								)
							: [],
						detail: typeof conflict.detail === "string" ? conflict.detail : "",
					},
				];
			})
		: [];

const asHealthSnapshot = (value: unknown): SourceLinkHealthSnapshot => {
	const snapshot = { ok: 0, broken: 0, unknown: 0, noLink: 0 };
	if (value && typeof value === "object") {
		const v = value as Record<string, unknown>;
		snapshot.ok = asNumber(v.ok) ?? 0;
		snapshot.broken = asNumber(v.broken) ?? 0;
		snapshot.unknown = asNumber(v.unknown) ?? 0;
		snapshot.noLink = asNumber(v.noLink) ?? 0;
	}
	return snapshot;
};

export const getAnswerConsistency = (
	parts: readonly unknown[],
): AnswerConsistency | null => {
	for (const part of parts) {
		if (!part || typeof part !== "object") continue;
		const candidate = part as {
			type?: string;
			providerMetadata?: Record<string, Record<string, unknown>>;
		};
		if (candidate.type !== "text") continue;
		const askly = candidate.providerMetadata?.askly;
		if (!askly || typeof askly.answerFingerprint !== "string") continue;
		return {
			answerFingerprint: askly.answerFingerprint,
			fingerprintVersion: asNumber(askly.fingerprintVersion) ?? 1,
			conflictDetected: askly.conflictDetected === true,
			conflicts: asConflicts(askly.conflicts),
			lastVerified: asNumber(askly.lastVerified) ?? 0,
			sourceLinkHealth: asHealthSnapshot(askly.sourceLinkHealth),
		};
	}
	return null;
};

const formatVerified = (timestamp: number): string =>
	timestamp > 0 ? new Date(timestamp).toLocaleString() : "unknown";

const linkHealthLabel = (health: SourceLinkHealth | undefined): string => {
	switch (health) {
		case "ok":
			return "Link OK";
		case "broken":
			return "Link broken";
		case "no-link":
			return "No source link";
		default:
			return "Link not checked";
	}
};

const markdownComponents: Options["components"] = {
	a: ({ children, href, node: _node, ...props }) =>
		href?.startsWith("#askly-source-") ? (
			<a className="font-medium text-primary underline" href={href} {...props}>
				{children}
			</a>
		) : (
			<a
				className="font-medium text-primary underline"
				href={href}
				rel="noreferrer"
				target="_blank"
				{...props}
			>
				{children}
			</a>
		),
};

export type GroundedAnswerProps = {
	text: string;
	citations: AnswerCitation[];
	consistency?: AnswerConsistency | null;
	className?: string;
};

export const GroundedAnswer = ({
	text,
	citations,
	consistency,
	className,
}: GroundedAnswerProps) => {
	const citedText = useMemo(() => {
		const ids = new Set(citations.map((citation) => citation.id));
		return text.replace(/\[(\d+)\]/g, (marker, number: string) =>
			ids.has(number) ? `[${number}](#askly-source-${number})` : marker,
		);
	}, [citations, text]);

	return (
		<div className={cn("flex flex-col gap-2", className)}>
			<AIResponse options={{ components: markdownComponents }}>
				{citedText}
			</AIResponse>
			{consistency && <AnswerConsistencyLabels consistency={consistency} />}
			{citations.length > 0 && (
				<details className="rounded-lg border border-hairline bg-surface-1 px-2.5 py-1.5 text-xs">
					<summary className="cursor-pointer font-medium text-ink-muted select-none hover:text-foreground">
						Sources ({citations.length})
					</summary>
					<ol className="mt-2 flex flex-col gap-2 border-t border-hairline pt-2">
						{citations.map((citation, index) => (
							<li
								className="flex flex-col gap-0.5"
								id={`askly-source-${index + 1}`}
								key={citation.id}
							>
								<div className="flex flex-wrap items-baseline gap-1.5">
									<span className="font-mono font-medium text-link-accent tabular-nums">
										[{index + 1}]
									</span>
									<span className="font-medium text-foreground">
										{citation.title}
									</span>
									{citation.page && (
										<span className="font-mono text-ink-subtle tabular-nums">
											p. {citation.page}
										</span>
									)}
									<span className="text-ink-subtle">
										{linkHealthLabel(citation.sourceLinkHealth)}
									</span>
									{citation.sourceLastVerified !== undefined && (
										<span className="text-ink-subtle">
											last verified{" "}
											{formatVerified(citation.sourceLastVerified)}
										</span>
									)}
								</div>
								<p className="line-clamp-3 text-ink-muted">
									“{citation.snippet}”
								</p>
								{citation.url && (
									<a
										className="text-link-accent underline underline-offset-2"
										href={citation.url}
										rel="noreferrer"
										target="_blank"
									>
										Open source
									</a>
								)}
							</li>
						))}
					</ol>
				</details>
			)}
		</div>
	);
};
