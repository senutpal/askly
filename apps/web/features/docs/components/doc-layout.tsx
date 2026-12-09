"use client";

import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarRail,
	SidebarTrigger,
} from "@workspace/ui";
import { ChevronDown, ChevronRight, Home } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type React from "react";
import { ModeToggle } from "@/components/mode-toggle";
import { documentationNavigation } from "../config/navigation";
import type { TocEntry } from "../lib/markdown/types";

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

	return (
		<SidebarProvider
			style={
				{
					"--sidebar-width": "16.58rem",
				} as React.CSSProperties
			}
		>
			<div className="relative flex min-h-screen w-full">
				<header className="fixed top-0 left-0 right-0 z-50 flex h-14 items-center justify-between gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:px-6">
					<div className="flex items-center gap-3">
						<Link href="/" className="flex items-center space-x-2">
							<Image alt="Logo" height={25} width={25} src="/logo.svg" />
							<span className="hidden text-xl font-bold tracking-tight md:inline-block">
								Askly
							</span>
						</Link>
						<SidebarTrigger className="ml-2 h-8 w-8 text-muted-foreground hover:text-foreground md:ml-24" />
						<div className="ml-1 mr-2 h-14 w-[1px] border-r bg-transparent" />

						<Breadcrumb className="hidden md:block">
							<BreadcrumbList>
								<BreadcrumbItem>
									<BreadcrumbLink
										href="/docs"
										className="flex items-center gap-1 hover:text-foreground"
									>
										<Home className="h-4 w-4" />
									</BreadcrumbLink>
								</BreadcrumbItem>

								{activeGroup ? (
									<>
										<BreadcrumbSeparator>
											<ChevronRight className="h-3.5 w-3.5 text-muted-foreground/70" />
										</BreadcrumbSeparator>
										<BreadcrumbItem className="hidden md:block">
											<BreadcrumbLink className="cursor-default font-medium text-muted-foreground hover:text-muted-foreground">
												{activeGroup.group}
											</BreadcrumbLink>
										</BreadcrumbItem>
									</>
								) : null}

								<BreadcrumbSeparator className="hidden md:block">
									<ChevronRight className="h-3.5 w-3.5 text-muted-foreground/70" />
								</BreadcrumbSeparator>
								<BreadcrumbItem>
									<BreadcrumbPage className="font-medium text-foreground">
										{title}
									</BreadcrumbPage>
								</BreadcrumbItem>
							</BreadcrumbList>
						</Breadcrumb>
					</div>

					<div className="flex items-center gap-3">
						<Link
							href="/help"
							className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline"
						>
							Help center
						</Link>
						<ModeToggle />
					</div>
				</header>

				<Sidebar className="pt-14">
					<SidebarContent className="px-2 py-2">
						{documentationNavigation.map((group, index) => {
							const isGroupActive = group.group === activeGroup?.group;

							return (
								<Collapsible
									key={group.group}
									defaultOpen={isGroupActive || (index === 0 && !activeGroup)}
									className="group/collapsible"
								>
									<SidebarGroup className="gap-1">
										<SidebarGroupLabel asChild>
											<CollapsibleTrigger className="w-full px-2 transition-colors hover:text-foreground">
												<span className="text-base font-semibold">
													{group.group}
												</span>
												<ChevronDown className="ml-auto h-4 w-4 shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
											</CollapsibleTrigger>
										</SidebarGroupLabel>
										<CollapsibleContent className="ml-4">
											<SidebarGroupContent>
												<SidebarMenu>
													{group.sections.map((section) => {
														const isActive = pathname === section.href;
														const Icon = section.icon || ChevronRight;

														return (
															<SidebarMenuItem key={section.href}>
																<SidebarMenuButton
																	asChild
																	isActive={isActive}
																	tooltip={section.title}
																	className={`
                                  group/item relative h-9 px-2.5 text-sm transition-all duration-200 ease-in-out
                                  ${
																		isActive
																			? "bg-primary/5 font-bold text-primary"
																			: "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
																	}
                                `}
																>
																	<Link
																		href={section.href}
																		className="flex items-center gap-3"
																	>
																		<Icon
																			className={`
                                    h-4 w-4 shrink-0 transition-transform duration-200
                                    ${isActive ? "text-primary" : "text-muted-foreground/70 group-hover/item:text-foreground"}
                                  `}
																		/>
																		<span
																			className={`line-clamp-1 ${isActive ? "font-semibold" : ""}`}
																		>
																			{section.title}
																		</span>
																	</Link>
																</SidebarMenuButton>
															</SidebarMenuItem>
														);
													})}
												</SidebarMenu>
											</SidebarGroupContent>
										</CollapsibleContent>
									</SidebarGroup>
								</Collapsible>
							);
						})}
					</SidebarContent>

					<SidebarRail />
				</Sidebar>

				<SidebarInset className="pt-14">
					<main className="relative flex-1 overflow-hidden px-6 py-10 md:px-12 lg:px-16 lg:py-14">
						<div
							className={
								visibleToc && visibleToc.length > 0
									? "mx-auto grid w-full max-w-6xl gap-12 xl:grid-cols-[minmax(0,1fr)_14rem]"
									: "mx-auto w-full max-w-4xl"
							}
						>
							<div className="min-w-0 max-w-4xl">
								<div className="mb-10 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
									<h1 className="scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl">
										{title}
									</h1>
									{description ? (
										<p className="text-xl leading-8 text-muted-foreground">
											{description}
										</p>
									) : null}
								</div>

								<div className="animate-in fade-in slide-in-from-bottom-8 fill-mode-backwards duration-700 delay-100 ease-out">
									{children}
								</div>

								<div className="mt-16 flex justify-between border-t pt-8" />
							</div>

							{visibleToc && visibleToc.length > 0 ? (
								<aside className="hidden xl:block">
									<div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto border-l border-border pl-6">
										<p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
											On this page
										</p>
										<nav className="space-y-1.5">
											{visibleToc.map((entry) => (
												<a
													key={entry.id}
													href={`#${entry.id}`}
													className={`block text-sm leading-5 text-muted-foreground transition-colors hover:text-foreground ${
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
					</main>
				</SidebarInset>
			</div>
		</SidebarProvider>
	);
};
