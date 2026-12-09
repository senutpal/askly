"use client";

import { api } from "@workspace/backend/api";
import type { SupportedLanguage } from "@workspace/shared/types";
import { Badge } from "@workspace/ui";
import { useQuery } from "convex/react";
import { ArrowLeft, FileQuestion, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { HelpCenterCopy } from "../config/copy.types";
import { helpCenterPath } from "../config/paths";
import { formatHelpCenterDate } from "../lib/format";
import { ArticleBody } from "./article-body";
import { HelpCenterMessage } from "./help-center-message";

const ArticleSkeleton = ({ copy }: { copy: HelpCenterCopy }) => (
	<div aria-busy="true" className="space-y-8">
		<div className="h-4 w-40 animate-pulse rounded bg-surface-2" />
		<div className="space-y-4">
			<div className="h-10 w-3/4 animate-pulse rounded-lg bg-surface-2" />
			<div className="h-4 w-56 animate-pulse rounded bg-surface-2" />
		</div>
		<div className="space-y-3">
			<div className="h-4 w-full animate-pulse rounded bg-surface-2" />
			<div className="h-4 w-11/12 animate-pulse rounded bg-surface-2" />
			<div className="h-4 w-10/12 animate-pulse rounded bg-surface-2" />
			<div className="h-4 w-full animate-pulse rounded bg-surface-2" />
		</div>
		<span className="sr-only">{copy.loading}</span>
	</div>
);

export const ArticleReader = ({
	locale,
	organizationId,
	entryId,
	copy,
}: {
	locale: SupportedLanguage;
	organizationId: string;
	entryId: string;
	copy: HelpCenterCopy;
}) => {
	const document = useQuery(api.public.helpCenter.getDocument, {
		organizationId,
		entryId,
	});

	if (document === undefined) {
		return <ArticleSkeleton copy={copy} />;
	}

	if (!document) {
		return (
			<HelpCenterMessage
				description={copy.unavailableDescription}
				icon={FileQuestion}
				title={copy.unavailableTitle}
			/>
		);
	}

	return (
		<div className="space-y-8">
			<Link
				href={helpCenterPath({ locale, organizationId })}
				className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-ink-subtle transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
			>
				<ArrowLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
				{copy.backToHelpCenter}
			</Link>

			<article className="space-y-8 rounded-2xl border border-hairline bg-surface-1 p-6 sm:p-8 md:p-10">
				<header className="space-y-3 border-b border-hairline pb-6 text-start">
					{document.category ? (
						<Badge
							className="rounded-md font-normal"
							lang=""
							variant="secondary"
						>
							{document.category}
						</Badge>
					) : null}
					<h1
						className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
						lang=""
					>
						{document.title}
					</h1>
					{document.revisedAt ? (
						<p className="text-sm text-ink-subtle tabular-nums">
							{copy.updatedLabel}{" "}
							{formatHelpCenterDate(document.revisedAt, locale)}
						</p>
					) : null}
				</header>

				<ArticleBody
					content={document.content}
					emptyLabel={copy.emptyArticle}
				/>

				{document.truncated ? (
					<p className="flex items-start gap-3 rounded-xl border border-hairline bg-surface-2 p-4 text-sm leading-6 text-ink-muted">
						<TriangleAlert
							aria-hidden="true"
							className="mt-0.5 size-4 shrink-0 text-warning"
						/>
						<span>{copy.truncatedNotice}</span>
					</p>
				) : null}
			</article>
		</div>
	);
};
