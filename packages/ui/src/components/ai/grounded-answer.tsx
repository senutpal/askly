"use client";

import { useMemo } from "react";
import type { Options } from "react-markdown";
import { cn } from "../../lib/utils";
import { AIResponse } from "./response";

export type AnswerCitation = {
	id: string;
	title: string;
	snippet: string;
	page?: string;
	url?: string;
};

type SourcePart = {
	type: string;
	sourceId?: string;
	title?: string;
	url?: string;
	providerMetadata?: Record<string, Record<string, unknown>>;
};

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
		const page = metadata.page;
		return [
			{
				id: source.sourceId ?? source.url ?? source.title ?? "source",
				title: source.title ?? "Official document",
				snippet,
				...(typeof page === "string" || typeof page === "number"
					? { page: String(page) }
					: {}),
				...(source.url ? { url: source.url } : {}),
			},
		];
	});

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
	className?: string;
};

export const GroundedAnswer = ({
	text,
	citations,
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
			{citations.length > 0 && (
				<details className="rounded-md border border-border bg-background/60 px-2 py-1 text-xs">
					<summary className="cursor-pointer font-medium">
						Sources ({citations.length})
					</summary>
					<ol className="mt-2 flex flex-col gap-2">
						{citations.map((citation, index) => (
							<li
								className="flex flex-col gap-0.5"
								id={`askly-source-${index + 1}`}
								key={citation.id}
							>
								<div className="flex flex-wrap items-baseline gap-1">
									<span className="font-medium text-primary">
										[{index + 1}]
									</span>
									<span className="font-medium">{citation.title}</span>
									{citation.page && (
										<span className="text-muted-foreground">
											p. {citation.page}
										</span>
									)}
								</div>
								<p className="line-clamp-3 text-muted-foreground">
									“{citation.snippet}”
								</p>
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
						))}
					</ol>
				</details>
			)}
		</div>
	);
};
