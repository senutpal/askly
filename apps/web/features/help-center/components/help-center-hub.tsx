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
		<div className="space-y-14">
			<section className="max-w-2xl space-y-4">
				<p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
					Askly
				</p>
				<h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
					{copy.helpCenter}
				</h1>
				<p className="text-lg leading-relaxed text-muted-foreground">
					{copy.tagline}
				</p>
			</section>

			<section className="max-w-2xl rounded-3xl border border-border/60 bg-muted/20 p-6 md:p-8">
				<OrganizationLookup copy={copy} locale={locale} />
			</section>

			<section className="space-y-5">
				<div className="flex items-center gap-2">
					<Languages className="h-5 w-5 text-muted-foreground" />
					<h2 className="text-xl font-semibold">{copy.hubLanguages}</h2>
				</div>
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{getAllLanguages().map((language) => (
						<Link
							href={`/help/${language.code}`}
							key={language.code}
							className="group flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/60 px-4 py-3 transition-colors hover:border-primary/40 hover:bg-muted/40"
						>
							<span>
								<span className="block font-medium">{language.nativeName}</span>
								<span className="block text-xs text-muted-foreground">
									{language.name}
								</span>
							</span>
							<ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
						</Link>
					))}
				</div>
			</section>
		</div>
	);
};
