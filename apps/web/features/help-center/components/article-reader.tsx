"use client";

import { api } from "@workspace/backend/api";
import type { SupportedLanguage } from "@workspace/shared/types";
import { Badge } from "@workspace/ui";
import { useQuery } from "convex/react";
import { ArrowLeft, FileQuestion } from "lucide-react";
import Link from "next/link";
import type { HelpCenterCopy } from "../config/copy.types";
import { helpCenterPath } from "../config/paths";
import { formatHelpCenterDate } from "../lib/format";
import { ArticleBody } from "./article-body";
import { HelpCenterMessage } from "./help-center-message";

const ArticleSkeleton = ({ copy }: { copy: HelpCenterCopy }) => (
	<div aria-busy="true" className="space-y-8">
		<div className="h-4 w-40 animate-pulse rounded bg-muted" />
		<div className="space-y-4">
			<div className="h-10 w-3/4 animate-pulse rounded-lg bg-muted" />
			<div className="h-4 w-56 animate-pulse rounded bg-muted" />
		</div>
		<div className="space-y-3">
			<div className="h-4 w-full animate-pulse rounded bg-muted" />
			<div className="h-4 w-11/12 animate-pulse rounded bg-muted" />
			<div className="h-4 w-10/12 animate-pulse rounded bg-muted" />
			<div className="h-4 w-full animate-pulse rounded bg-muted" />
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
				className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
			>
				<ArrowLeft className="h-4 w-4" />
				{copy.backToHelpCenter}
			</Link>

			<article className="space-y-8">
				<header className="space-y-3 border-b border-border/60 pb-6">
					{document.category ? (
						<Badge
							variant="secondary"
							className="rounded-md font-normal"
							lang=""
						>
							{document.category}
						</Badge>
					) : null}
					<h1 className="text-3xl font-bold tracking-tight md:text-4xl" lang="">
						{document.title}
					</h1>
					{document.revisedAt ? (
						<p className="text-sm text-muted-foreground">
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
					<p className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
						{copy.truncatedNotice}
					</p>
				) : null}
			</article>
		</div>
	);
};
