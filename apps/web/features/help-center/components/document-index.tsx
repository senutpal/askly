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
			className="group flex items-center justify-between gap-4 px-5 py-5 transition-colors hover:bg-muted/40 sm:px-6"
		>
			<div className="min-w-0 space-y-1.5">
				<h2
					className="truncate text-lg font-semibold tracking-tight group-hover:text-primary"
					lang=""
				>
					{document.title}
				</h2>
				<div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
					{document.category ? (
						<Badge
							variant="secondary"
							className="rounded-md font-normal"
							lang=""
						>
							{document.category}
						</Badge>
					) : null}
					{document.revisedAt ? (
						<span>
							{copy.updatedLabel}{" "}
							{formatHelpCenterDate(document.revisedAt, locale)}
						</span>
					) : null}
				</div>
			</div>
			<span className="hidden shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground group-hover:text-primary sm:flex">
				{copy.readArticle}
				<ArrowRight className="h-4 w-4" />
			</span>
		</Link>
	</li>
);

const DocumentIndexSkeleton = ({ copy }: { copy: HelpCenterCopy }) => (
	<div aria-busy="true" className="space-y-8">
		<div className="space-y-3">
			<div className="h-9 w-56 animate-pulse rounded-lg bg-muted" />
			<div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted" />
		</div>
		<div className="overflow-hidden rounded-3xl border border-border/60">
			<div className="h-24 animate-pulse border-b border-border/60 bg-muted/40" />
			<div className="h-24 animate-pulse border-b border-border/60 bg-muted/30" />
			<div className="h-24 animate-pulse bg-muted/20" />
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
				<Button asChild variant="outline">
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
				<Button asChild variant="outline">
					<Link href={helpCenterPath({ locale })}>{copy.helpCenter}</Link>
				</Button>
			</HelpCenterMessage>
		);
	}

	return (
		<div className="space-y-8">
			<header className="space-y-3">
				<h1 className="text-3xl font-bold tracking-tight md:text-4xl">
					{copy.articlesTitle}
				</h1>
				<p className="text-muted-foreground">{copy.articlesDescription}</p>
				<p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
					{result.documents.length} {copy.articlesLabel}
				</p>
			</header>

			<ol className="divide-y divide-border/60 overflow-hidden rounded-3xl border border-border/60 bg-background/60">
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
				<p className="text-sm text-muted-foreground">
					{copy.moreArticlesNotice}
				</p>
			) : null}
		</div>
	);
};
