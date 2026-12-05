import { getLanguageDirection } from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ModeToggle } from "@/components/mode-toggle";
import type { HelpCenterCopy } from "../config/copy.types";
import { LanguageSwitcher } from "./language-switcher";

export const HelpCenterFrame = ({
	locale,
	copy,
	children,
}: {
	locale: SupportedLanguage;
	copy: HelpCenterCopy;
	children: ReactNode;
}) => (
	<div
		className="flex min-h-screen flex-col bg-background text-foreground"
		lang={locale}
		dir={getLanguageDirection(locale)}
	>
		<header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
			<div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
				<div className="flex min-w-0 items-center gap-5">
					<Link href="/" className="flex shrink-0 items-center gap-2">
						<Image
							alt="Askly"
							height={25}
							lang="en"
							src="/logo.svg"
							width={25}
						/>
						<span className="text-lg font-bold tracking-tight" lang="en">
							Askly
						</span>
					</Link>
					<span className="hidden truncate text-sm font-medium text-muted-foreground sm:inline">
						{copy.helpCenter}
					</span>
				</div>
				<div className="flex items-center gap-2 sm:gap-3">
					<Link
						href="/docs"
						className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline"
					>
						{copy.documentation}
					</Link>
					<LanguageSwitcher currentLocale={locale} label={copy.languageLabel} />
					<ModeToggle />
				</div>
			</div>
		</header>

		<main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 md:px-6 md:py-14">
			{children}
		</main>

		<footer className="border-t border-border/60 bg-muted/20">
			<div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-6">
				<p>{copy.footerNote}</p>
				<Link
					href="/docs"
					className="font-medium transition-colors hover:text-foreground"
				>
					{copy.documentation}
				</Link>
			</div>
		</footer>
	</div>
);
