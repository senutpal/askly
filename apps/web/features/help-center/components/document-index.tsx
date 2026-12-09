"use client";

import { api } from "@workspace/backend/api";
import type { HelpCenterDocumentSummary } from "@workspace/backend/types";
import type { SupportedLanguage } from "@workspace/shared/types";
import { Badge, Button } from "@workspace/ui";
import { useQuery } from "convex/react";
import { ArrowRight, FileText, SearchX } from "lucide-react";
import Link from "next/link";
import type { HelpCenterCopy } from "../config/copy.types";
import { HELP_CENTER_DOCUMENT_LIMIT, helpCenterPath } from "../config/paths";
import { formatHelpCenterDate } from "../lib/format";
import { HelpCenterMessage } from "./help-center-message";

const DocumentRow = ({
	locale,
	organizationId,
	document,
	copy,
}: {
	locale: SupportedLanguage;
	organizationId: string;
	document: HelpCenterDocumentSummary;
	copy: HelpCenterCopy;
}) => (
	<li>
		<Link
			href={helpCenterPath({
				locale,
				organizationId,
				entryId: document.id,
			})}
			className="group flex min-h-16 items-center justify-between gap-4 px-5 py-5 transition-[color,background-color] duration-150 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-surface-3 sm:px-6"
		>
			<div className="min-w-0 space-y-1.5 text-start">
				<h2
					className="truncate text-base font-semibold tracking-tight transition-colors duration-150 group-hover:text-link-accent"
					lang=""
				>
					{document.title}
				</h2>
				<div className="flex flex-wrap items-center gap-2 text-sm text-ink-subtle">
					{document.category ? (
						<Badge
							className="rounded-md font-normal"
							lang=""
							variant="secondary"
						>
							{document.category}
						</Badge>
					) : null}
					{document.revisedAt ? (
						<span className="tabular-nums">
							{copy.updatedLabel}{" "}
							{formatHelpCenterDate(document.revisedAt, locale)}
						</span>
					) : null}
				</div>
			</div>
			<span className="hidden shrink-0 items-center gap-1.5 text-sm font-medium text-link-accent sm:flex">
				{copy.readArticle}
				<ArrowRight
					aria-hidden="true"
					className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 rtl:-scale-x-100"
				/>
			</span>
		</Link>
	</li>
);

const DocumentIndexSkeleton = ({ copy }: { copy: HelpCenterCopy }) => (
	<div aria-busy="true" className="space-y-8">
		<div className="space-y-3">
			<div className="h-9 w-56 animate-pulse rounded-lg bg-surface-2" />
			<div className="h-4 w-80 max-w-full animate-pulse rounded bg-surface-2" />
		</div>
		<div className="overflow-hidden rounded-2xl border border-hairline bg-surface-1">
			<div className="h-24 animate-pulse border-b border-hairline bg-surface-2" />
			<div className="h-24 animate-pulse border-b border-hairline bg-surface-2/70" />
			<div className="h-24 animate-pulse bg-surface-2/40" />
		</div>
		<span className="sr-only">{copy.loading}</span>
	</div>
);

export const DocumentIndex = ({
	locale,
	organizationId,
	copy,
}: {
	locale: SupportedLanguage;
	organizationId: string;
	copy: HelpCenterCopy;
}) => {
	const result = useQuery(api.public.helpCenter.listDocuments, {
		organizationId,
		limit: HELP_CENTER_DOCUMENT_LIMIT,
	});

	if (result === undefined) {
		return <DocumentIndexSkeleton copy={copy} />;
	}

	if (!result.organizationFound) {
		return (
			<HelpCenterMessage
				description={copy.unavailableDescription}
				icon={SearchX}
				title={copy.unavailableTitle}
			>
				<Button asChild className="h-10" variant="outline">
					<Link href={helpCenterPath({ locale })}>{copy.helpCenter}</Link>
				</Button>
			</HelpCenterMessage>
		);
	}

	if (result.documents.length === 0) {
		return (
			<HelpCenterMessage
				description={copy.noArticlesDescription}
				icon={FileText}
				title={copy.noArticlesTitle}
			>
				<Button asChild className="h-10" variant="outline">
					<Link href={helpCenterPath({ locale })}>{copy.helpCenter}</Link>
				</Button>
			</HelpCenterMessage>
		);
	}

	return (
		<div className="space-y-8">
			<header className="space-y-3 text-start">
				<h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
					{copy.articlesTitle}
				</h1>
				<p className="max-w-2xl text-ink-muted">{copy.articlesDescription}</p>
				<p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-subtle tabular-nums">
					{result.documents.length} {copy.articlesLabel}
				</p>
			</header>

			<ol className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface-1">
				{result.documents.map((document) => (
					<DocumentRow
						copy={copy}
						document={document}
						key={document.id}
						locale={locale}
						organizationId={organizationId}
					/>
				))}
			</ol>

			{result.hasMore ? (
				<p className="text-sm text-ink-subtle">{copy.moreArticlesNotice}</p>
			) : null}
		</div>
	);
};
