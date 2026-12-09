"use client";

import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@workspace/ui";
import { ChevronRight, Home } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type React from "react";
import { ModeToggle } from "@/components/mode-toggle";
import { documentationNavigation } from "../config/navigation";
import type { TocEntry } from "../lib/markdown/types";
import { ArticleNav } from "./article-nav";
import { DocsSidebar } from "./docs-sidebar";

interface DocLayoutProps {
	children: React.ReactNode;
	title: string;
	description?: string;
	toc?: TocEntry[];
}

export const DocLayout = ({
	children,
	title,
	description,
	toc,
}: DocLayoutProps) => {
	const pathname = usePathname();
	const activeGroup = documentationNavigation.find((group) =>
		group.sections.some((section) => section.href === pathname),
	);
	const visibleToc = toc?.filter(
		(entry) => entry.level === 2 || entry.level === 3,
	);
	const hasToc = Boolean(visibleToc && visibleToc.length > 0);

	return (
		<SidebarProvider
			className="flex-col bg-canvas text-foreground"
			style={
				{
					"--sidebar-width": "16.5rem",
				} as React.CSSProperties
			}
		>
			<header className="sticky top-0 z-50 flex h-14 w-full shrink-0 items-center justify-between gap-4 border-b border-hairline bg-canvas/90 px-4 backdrop-blur-md md:px-6">
				<div className="flex min-w-0 items-center gap-2 md:gap-3">
					<Link
						href="/"
						aria-label="Askly home"
						className="flex shrink-0 items-center gap-2"
					>
						<Image alt="" height={24} width={24} src="/logo.svg" />
						<span className="hidden text-base font-semibold tracking-tight md:inline">
							Askly
						</span>
					</Link>
					<span aria-hidden="true" className="h-5 w-px bg-hairline" />
					<SidebarTrigger className="size-10 text-ink-subtle hover:text-foreground md:ml-20 md:size-8" />
					<Breadcrumb className="hidden min-w-0 md:block">
						<BreadcrumbList className="text-ink-subtle">
							<BreadcrumbItem>
								<BreadcrumbLink
									href="/docs"
									aria-label="Documentation home"
									className="flex items-center gap-1 hover:text-foreground"
								>
									<Home aria-hidden="true" className="size-4" />
								</BreadcrumbLink>
							</BreadcrumbItem>

							{activeGroup ? (
								<>
									<BreadcrumbSeparator>
										<ChevronRight
											aria-hidden="true"
											className="size-3.5 text-ink-subtle"
										/>
									</BreadcrumbSeparator>
									<BreadcrumbItem className="hidden md:block">
										<BreadcrumbLink className="cursor-default font-medium text-ink-subtle hover:text-ink-subtle">
											{activeGroup.group}
										</BreadcrumbLink>
									</BreadcrumbItem>
								</>
							) : null}

							<BreadcrumbSeparator className="hidden md:block">
								<ChevronRight
									aria-hidden="true"
									className="size-3.5 text-ink-subtle"
								/>
							</BreadcrumbSeparator>
							<BreadcrumbItem>
								<BreadcrumbPage className="font-medium text-foreground">
									{title}
								</BreadcrumbPage>
							</BreadcrumbItem>
						</BreadcrumbList>
					</Breadcrumb>
				</div>

				<div className="flex shrink-0 items-center gap-1 sm:gap-2">
					<Link
						href="/help"
						className="hidden min-h-10 items-center text-sm font-medium text-ink-subtle transition-colors hover:text-foreground sm:inline-flex"
					>
						Help center
					</Link>
					<div className="[&_button]:size-10 md:[&_button]:size-8">
						<ModeToggle />
					</div>
				</div>
			</header>

			<div className="flex w-full flex-1">
				<DocsSidebar />

				<SidebarInset className="min-w-0 flex-1 bg-canvas">
					<div className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-6 md:px-8 lg:px-10 lg:py-14">
						<div
							className={
								hasToc
									? "grid gap-10 xl:grid-cols-[minmax(0,68ch)_14rem] xl:justify-between"
									: ""
							}
						>
							<div className="min-w-0 max-w-[68ch]">
								<header className="mb-10 space-y-4 border-b border-hairline pb-8">
									<h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
										{title}
									</h1>
									{description ? (
										<p className="text-lg leading-8 text-ink-muted">
											{description}
										</p>
									) : null}
								</header>

								<article>{children}</article>

								<ArticleNav />
							</div>

							{hasToc ? (
								<aside aria-label="On this page" className="hidden xl:block">
									<div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto border-l border-hairline pl-5">
										<p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
											On this page
										</p>
										<nav aria-label="Page sections" className="space-y-1">
											{visibleToc?.map((entry) => (
												<a
													key={entry.id}
													href={`#${entry.id}`}
													className={`block rounded py-1 text-sm leading-5 text-ink-muted transition-colors hover:text-foreground ${
														entry.level === 3 ? "pl-3" : ""
													}`}
												>
													{entry.title}
												</a>
											))}
										</nav>
									</div>
								</aside>
							) : null}
						</div>
					</div>
				</SidebarInset>
			</div>
		</SidebarProvider>
	);
};
