import type { SupportedLanguage } from "@workspace/shared/types";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ModeToggle } from "@/components/mode-toggle";
import type { HelpCenterCopy } from "../config/copy.types";
import { LanguageSwitcher } from "./language-switcher";

const FOCUS_RING =
	"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

export const HelpCenterFrame = ({
	locale,
	copy,
	children,
}: {
	locale: SupportedLanguage;
	copy: HelpCenterCopy;
	children: ReactNode;
}) => (
	<div className="flex min-h-dvh flex-col bg-canvas text-foreground">
		<header className="sticky top-0 z-50 border-b border-hairline bg-canvas/90 backdrop-blur-md">
			<div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-6">
				<div className="flex min-w-0 items-center gap-3 sm:gap-4">
					<Link
						className={`flex min-h-10 shrink-0 items-center gap-2 rounded-md ${FOCUS_RING}`}
						href="/"
					>
						<Image alt="" height={25} src="/logo.svg" width={25} />
						<span className="text-lg font-semibold tracking-tight" lang="en">
							Askly
						</span>
					</Link>
					<span className="hidden truncate border-s border-hairline ps-4 text-sm text-ink-subtle sm:inline">
						{copy.helpCenter}
					</span>
				</div>
				<div className="flex items-center gap-2 sm:gap-3">
					<Link
						className={`hidden min-h-10 items-center text-sm font-medium text-ink-subtle transition-colors duration-150 hover:text-foreground sm:inline-flex ${FOCUS_RING}`}
						href="/docs"
					>
						{copy.documentation}
					</Link>
					<LanguageSwitcher currentLocale={locale} label={copy.languageLabel} />
					<ModeToggle />
				</div>
			</div>
		</header>

		<main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-6 md:py-14">
			{children}
		</main>

		<footer className="border-t border-hairline bg-surface-1">
			<div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-5 py-8 text-sm text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
				<p className="text-start">{copy.footerNote}</p>
				<Link
					className={`inline-flex min-h-10 items-center font-medium text-ink-subtle transition-colors duration-150 hover:text-foreground ${FOCUS_RING}`}
					href="/docs"
				>
					{copy.documentation}
				</Link>
			</div>
		</footer>
	</div>
);
