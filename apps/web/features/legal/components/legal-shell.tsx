import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ModeToggle } from "@/components/mode-toggle";

export const LEGAL_LINKS = [
	{ href: "/privacy", label: "Privacy" },
	{ href: "/terms", label: "Terms" },
	{ href: "/changelog", label: "Changelog" },
] as const;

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
	<div className="flex min-h-screen flex-col bg-background text-foreground">
		<header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
			<div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 md:px-6">
				<Link href="/" className="flex shrink-0 items-center gap-2">
					<Image alt="Askly" height={25} src="/logo.svg" width={25} />
					<span className="text-lg font-bold tracking-tight">Askly</span>
				</Link>
				<nav
					aria-label="Main"
					className="hidden items-center gap-5 text-sm font-medium text-muted-foreground sm:flex"
				>
					<Link
						className="transition-colors hover:text-foreground"
						href="/docs"
					>
						Documentation
					</Link>
					<Link
						className="transition-colors hover:text-foreground"
						href="/help"
					>
						Help center
					</Link>
				</nav>
				<div className="flex items-center gap-3">
					<Link
						className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground md:inline"
						href="/changelog"
					>
						What&apos;s new
					</Link>
					<ModeToggle />
				</div>
			</div>
		</header>

		<main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 md:px-6 md:py-16">
			<header className="mb-12 border-b border-border/60 pb-8">
				<h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
					{title}
				</h1>
				<p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
					{description}
				</p>
				{updated ? (
					<p className="mt-3 text-sm text-muted-foreground">
						Last updated: {updated}
					</p>
				) : null}
			</header>
			<div className="space-y-12">{children}</div>
		</main>

		<footer className="border-t border-border/60 bg-muted/20">
			<div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-6">
				<p>© {new Date().getFullYear()} Askly · GPL-3.0</p>
				<nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
					{LEGAL_LINKS.map((link) => (
						<Link
							className="font-medium transition-colors hover:text-foreground"
							href={link.href}
							key={link.href}
						>
							{link.label}
						</Link>
					))}
					<a
						className="font-medium transition-colors hover:text-foreground"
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
