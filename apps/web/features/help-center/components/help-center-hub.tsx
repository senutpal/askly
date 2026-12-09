import { getAllLanguages } from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";
import { ArrowUpRight, Languages } from "lucide-react";
import Link from "next/link";
import type { HelpCenterCopy } from "../config/copy.types";
import { OrganizationLookup } from "./organization-lookup";

export const HelpCenterHub = ({
	locale,
	copy,
}: {
	locale: SupportedLanguage;
	copy: HelpCenterCopy;
}) => {
	return (
		<div className="space-y-12">
			<section className="max-w-2xl space-y-3 text-start">
				<p
					className="text-xs font-medium uppercase tracking-[0.14em] text-ink-subtle"
					lang="en"
				>
					Askly
				</p>
				<h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
					{copy.helpCenter}
				</h1>
				<p className="text-lg leading-relaxed text-ink-muted">{copy.tagline}</p>
			</section>

			<section className="max-w-2xl rounded-2xl border border-hairline bg-surface-1 p-6 sm:p-8">
				<OrganizationLookup copy={copy} locale={locale} />
			</section>

			<section className="space-y-4">
				<div className="flex items-center gap-2">
					<Languages aria-hidden="true" className="size-5 text-ink-subtle" />
					<h2 className="text-lg font-semibold tracking-tight">
						{copy.hubLanguages}
					</h2>
				</div>
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{getAllLanguages().map((language) => (
						<Link
							href={`/help/${language.code}`}
							key={language.code}
							className="group flex min-h-12 items-center justify-between gap-3 rounded-xl border border-hairline bg-surface-1 px-4 py-3 transition-[color,background-color,border-color,transform] duration-150 hover:border-hairline-strong hover:bg-surface-2 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
						>
							<span className="min-w-0 text-start">
								<span
									className="block truncate font-medium"
									lang={language.code}
								>
									{language.nativeName}
								</span>
								<span
									className="block truncate text-xs text-ink-subtle"
									lang="en"
								>
									{language.name}
								</span>
							</span>
							<ArrowUpRight
								aria-hidden="true"
								className="size-4 shrink-0 text-ink-subtle transition-[color,transform] duration-150 group-hover:-translate-y-0.5 group-hover:text-foreground rtl:-scale-x-100"
							/>
						</Link>
					))}
				</div>
			</section>
		</div>
	);
};
