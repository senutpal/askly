"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { documentationNavigation } from "../config/navigation";

const articlePages = documentationNavigation.flatMap((group) => group.sections);

export const ArticleNav = () => {
	const pathname = usePathname();
	const currentIndex = articlePages.findIndex(
		(section) => section.href === pathname,
	);
	const previous = currentIndex > 0 ? articlePages[currentIndex - 1] : null;
	const next =
		currentIndex >= 0 && currentIndex < articlePages.length - 1
			? articlePages[currentIndex + 1]
			: null;

	if (!previous && !next) return null;

	return (
		<nav
			aria-label="Article navigation"
			className="mt-16 grid gap-3 border-t border-hairline pt-8 sm:grid-cols-2"
		>
			{previous ? (
				<Link
					href={previous.href}
					className="group flex min-h-16 flex-col justify-center gap-1 rounded-lg border border-hairline bg-surface-1 px-4 py-3 transition-colors hover:border-hairline-strong hover:bg-surface-2"
				>
					<span className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-ink-subtle">
						<ChevronLeft aria-hidden="true" className="size-3.5" />
						Previous
					</span>
					<span className="text-sm font-semibold text-foreground group-hover:text-link-accent">
						{previous.title}
					</span>
				</Link>
			) : null}
			{next ? (
				<Link
					href={next.href}
					className={`group flex min-h-16 flex-col justify-center gap-1 rounded-lg border border-hairline bg-surface-1 px-4 py-3 transition-colors hover:border-hairline-strong hover:bg-surface-2 sm:col-start-2 ${
						previous ? "sm:items-end sm:text-right" : ""
					}`}
				>
					<span className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-ink-subtle">
						Next
						<ChevronRight aria-hidden="true" className="size-3.5" />
					</span>
					<span className="text-sm font-semibold text-foreground group-hover:text-link-accent">
						{next.title}
					</span>
				</Link>
			) : null}
		</nav>
	);
};
