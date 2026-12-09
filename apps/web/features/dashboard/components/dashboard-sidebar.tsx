"use client";
import { OrganizationSwitcher, UserButton } from "@clerk/nextjs";
import { api } from "@workspace/backend/api";
import {
	cn,
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
	useSidebar,
} from "@workspace/ui";
import { useConvex } from "convex/react";
import { useQuery } from "convex-helpers/react/cache/hooks";
import {
	BarChart3,
	Blocks,
	Brain,
	Inbox,
	LayoutDashboard,
	LibraryBig,
	ListChecks,
	Mic,
	Palette,
	Shield,
	Webhook,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback } from "react";
import { OperatorAvailabilityToggle } from "./operator-availability-toggle";
export const DashboardSidebar = () => {
	const pathname = usePathname();
	const { state } = useSidebar();
	const isCollapsed = state === "collapsed";
	const convex = useConvex();
	const handlePrefetch = useCallback(
		(url: string) => {
			if (url === "/conversations") {
				convex.prewarmQuery({
					query: api.private.conversations.getMany,
					args: { paginationOpts: { numItems: 20, cursor: null } },
				});
			} else if (url === "/files") {
				convex.prewarmQuery({
					query: api.private.files.list,
					args: { paginationOpts: { numItems: 10, cursor: null } },
				});
			} else if (url === "/customization") {
				convex.prewarmQuery({
					query: api.private.widgetSettings.getOne,
					args: {},
				});
			} else if (url === "/integrations") {
				convex.prewarmQuery({
					query: api.private.plugins.getOne,
					args: { service: "vapi" },
				});
				convex.prewarmQuery({
					query: api.private.plugins.getOne,
					args: { service: "google-ai" },
				});
			} else if (url === "/plugins/vapi") {
				convex.prewarmQuery({
					query: api.private.plugins.getOne,
					args: { service: "vapi" },
				});
			} else if (url === "/plugins/ai") {
				convex.prewarmQuery({
					query: api.private.aiSettings.get,
					args: {},
				});
			} else if (url === "/analytics") {
				convex.prewarmQuery({
					query: api.private.analytics.getOverview,
					args: { days: 30 },
				});
			} else if (url === "/") {
				convex.prewarmQuery({
					query: api.private.conversations.getMany,
					args: { paginationOpts: { numItems: 5, cursor: null } },
				});
				convex.prewarmQuery({
					query: api.private.conversations.getStats,
					args: {},
				});
			}
		},
		[convex],
	);
	const escalatedStats = useQuery(api.private.conversations.getStats);
	const isAdmin = useQuery(api.private.memberships.myRole)?.isAdmin === true;
	const escalatedCount = escalatedStats?.escalated ?? 0;
	const navigationGroups = [
		{
			label: "Platform",
			items: [
				{
					title: "Dashboard",
					url: "/",
					icon: LayoutDashboard,
				},
				{ title: "Analytics", url: "/analytics", icon: BarChart3 },
			],
		},
		{
			label: "Customer support",
			items: [
				{
					title: "Conversations",
					url: "/conversations",
					icon: Inbox,
					badge:
						escalatedStats === undefined
							? undefined
							: escalatedCount > 0
								? `${escalatedCount}`
								: undefined,
				},
				{
					title: "Knowledge base",
					url: "/files",
					icon: LibraryBig,
				},
				{ title: "Rule cards", url: "/rule-cards", icon: ListChecks },
			],
		},
		{
			label: "Configuration",
			items: [
				{
					title: "Widget styling",
					url: "/customization",
					icon: Palette,
				},
				{
					title: "Integrations",
					url: "/integrations",
					icon: Blocks,
				},
				{
					title: "Voice assistant",
					url: "/plugins/vapi",
					icon: Mic,
				},
				{
					title: "AI provider",
					url: "/plugins/ai",
					icon: Brain,
				},
				...(isAdmin
					? [
							{ title: "Access control", url: "/admin", icon: Shield },
							{ title: "Webhooks", url: "/admin/webhooks", icon: Webhook },
						]
					: []),
			],
		},
	];
	const isActive = (url: string) => {
		if (url === "/") return pathname === "/";
		return pathname.startsWith(url);
	};
	return (
		<Sidebar collapsible="icon" className="border-r border-hairline">
			<SidebarHeader className="h-14 justify-center border-b border-hairline px-2">
				<SidebarMenu>
					<SidebarMenuItem>
						<div
							className={cn(
								"flex items-center gap-2 transition-all duration-300 ease-in-out",
								isCollapsed ? "justify-center" : "px-1",
							)}
						>
							<OrganizationSwitcher
								hidePersonal
								skipInvitationScreen
								appearance={{
									elements: {
										rootBox: "w-full! h-8!",
										avatarBox: "size-5! rounded-sm!",
										organizationSwitcherTrigger:
											"w-full! justify-center! group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-0!",
										organsizationPreview:
											"group-data-[collapsible=icon]:justify-center! gap-2!",
										organizationPreviewTextContainer:
											"group-data-[collapsible=icon]:hidden! text-xs! font-medium! text-sidebar-foreground!",
										organizationSwitcherTriggerIcon:
											"group-data-[collapsible=icon]:hidden! ml-auto! text-sidebar-foreground!",
									},
								}}
							/>
						</div>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>
			<SidebarContent className="group-data-[collapsible=icon]:mx-auto gap-5 px-2 py-4 scrollbar-none">
				{navigationGroups.map((group) => (
					<SidebarGroup
						key={group.label}
						className="group-data-[collapsible=icon]:p-0"
					>
						<SidebarGroupLabel className="h-7 px-2 text-[11px] font-medium tracking-normal text-ink-subtle group-data-[collapsible=icon]:hidden">
							{group.label}
						</SidebarGroupLabel>
						<SidebarGroupContent className="pt-1">
							<SidebarMenu className="gap-0.5">
								{group.items.map((item) => {
									const active = isActive(item.url);
									return (
										<SidebarMenuItem key={item.title}>
											<SidebarMenuButton
												asChild
												isActive={active}
												tooltip={item.title}
												className={cn(
													"h-8 rounded-md px-2 text-[13px] transition-colors duration-150",
													active
														? "bg-surface-1! text-foreground! shadow-2xs ring-1 ring-hairline"
														: "text-ink-subtle hover:bg-surface-3! hover:text-foreground!",
												)}
											>
												<Link
													href={item.url}
													className="flex items-center gap-2.5"
													onPointerEnter={() => handlePrefetch(item.url)}
													onFocus={() => handlePrefetch(item.url)}
												>
													<item.icon
														className={cn(
															"size-4 shrink-0",
															active ? "text-foreground" : "text-ink-subtle",
														)}
														strokeWidth={1.5}
													/>
													<span className="truncate">{item.title}</span>
													{item.badge && !isCollapsed && (
														<span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-sm bg-surface-3 px-1 text-[11px] font-medium tabular-nums text-ink-muted">
															{item.badge}
														</span>
													)}
												</Link>
											</SidebarMenuButton>
										</SidebarMenuItem>
									);
								})}
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				))}
			</SidebarContent>

			<SidebarFooter className="border-t border-hairline p-2">
				<SidebarMenu>
					<OperatorAvailabilityToggle />
					<SidebarMenuItem>
						<UserButton
							showName
							appearance={{
								elements: {
									rootBox: "w-full! h-8!",
									userButtonTrigger:
										"w-full! h-8! rounded-md! p-2! hover:bg-surface-3! hover:text-foreground! group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2!",
									userButtonBox:
										"w-full! flex-row-reverse! justify-end! gap-2! group-data-[collapsible=icon]:justify-center! text-sidebar-foreground!",
									userButtonOuterIdentifier:
										"pl-0! group-data-[collapsible=icon]:hidden",
									avatarBox: "size-4!",
								},
							}}
						/>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
};
