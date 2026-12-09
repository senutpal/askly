import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ModeToggle } from "@/components/mode-toggle";

export const LEGAL_LINKS = [
	{ href: "/privacy", label: "Privacy" },
	{ href: "/terms", label: "Terms" },
	{ href: "/changelog", label: "Changelog" },
] as const;

const NAV_LINK =
	"text-sm font-medium text-ink-subtle transition-colors duration-150 hover:text-foreground";

export const LegalShell = ({
	title,
	description,
	updated,
	children,
}: {
	title: string;
	description: string;
	updated?: string;
	children: ReactNode;
}) => (
	<div className="flex min-h-screen flex-col bg-canvas text-foreground">
		<header className="sticky top-0 z-50 border-b border-hairline bg-canvas/90 backdrop-blur-md">
			<div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-6">
				<Link
					className="flex shrink-0 items-center gap-2"
					href="/"
					aria-label="Askly home"
				>
					<Image alt="" height={24} src="/logo.svg" width={24} />
					<span className="text-base font-semibold tracking-tight">Askly</span>
				</Link>
				<div className="flex items-center gap-3 sm:gap-5">
					<nav aria-label="Askly" className="flex items-center gap-4 sm:gap-5">
						<Link className={NAV_LINK} href="/docs">
							Docs
						</Link>
						<Link className={`${NAV_LINK} hidden sm:inline`} href="/">
							Home
						</Link>
					</nav>
					<ModeToggle />
				</div>
			</div>
		</header>

		<main className="mx-auto w-full max-w-[68ch] flex-1 px-5 py-12 sm:px-6 sm:py-16">
			<header className="border-b border-hairline pb-8">
				<h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
					{title}
				</h1>
				<p className="mt-3 text-base leading-7 text-ink-muted">{description}</p>
				{updated ? (
					<p className="mt-4 text-xs font-medium tabular-nums text-ink-subtle">
						Last updated {updated}
					</p>
				) : null}
			</header>
			<div className="mt-10">{children}</div>
		</main>

		<footer className="border-t border-hairline bg-surface-1">
			<div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-5 py-8 text-sm text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
				<p className="tabular-nums">
					© {new Date().getFullYear()} Askly · GPL-3.0
				</p>
				<nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
					{LEGAL_LINKS.map((link) => (
						<Link
							className="transition-colors duration-150 hover:text-foreground"
							href={link.href}
							key={link.href}
						>
							{link.label}
						</Link>
					))}
					<a
						className="transition-colors duration-150 hover:text-foreground"
						href="https://github.com/senutpal/askly"
						rel="noreferrer"
						target="_blank"
					>
						GitHub
					</a>
				</nav>
			</div>
		</footer>
	</div>
);
