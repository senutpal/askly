"use client";

import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "@workspace/ui";
import { ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { documentationNavigation } from "../config/navigation";

export const DocsSidebar = () => {
	const pathname = usePathname();
	const activeGroup = documentationNavigation.find((group) =>
		group.sections.some((section) => section.href === pathname),
	);

	return (
		<nav aria-label="Documentation" className="shrink-0">
			<Sidebar className="pt-14">
				<SidebarContent className="px-2 py-3">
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
										<CollapsibleTrigger className="min-h-10 w-full rounded-md px-2 transition-colors hover:text-foreground md:min-h-8">
											<span className="text-sm font-semibold">
												{group.group}
											</span>
											<ChevronDown
												aria-hidden="true"
												className="ml-auto size-4 shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180"
											/>
										</CollapsibleTrigger>
									</SidebarGroupLabel>
									<CollapsibleContent>
										<SidebarGroupContent>
											<SidebarMenu>
												{group.sections.map((section) => {
													const isActive = pathname === section.href;
													const Icon = section.icon ?? ChevronRight;

													return (
														<SidebarMenuItem key={section.href}>
															<SidebarMenuButton
																asChild
																isActive={isActive}
																tooltip={section.title}
																className={`
                                  relative h-10 rounded-md px-2.5 text-sm transition-colors duration-150 md:h-9
                                  ${
																		isActive
																			? "bg-surface-2 font-semibold text-foreground"
																			: "text-ink-muted hover:bg-surface-2 hover:text-foreground"
																	}
                                `}
															>
																<Link
																	href={section.href}
																	aria-current={isActive ? "page" : undefined}
																	className="flex items-center gap-2.5"
																>
																	<Icon
																		aria-hidden="true"
																		className={`size-4 shrink-0 ${
																			isActive
																				? "text-link-accent"
																				: "text-ink-subtle"
																		}`}
																	/>
																	<span className="line-clamp-1">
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
		</nav>
	);
};
