import { cn } from "@workspace/ui";
import { ArrowRight, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type React from "react";
import type { NavigationSection } from "../../config/navigation";

export type LinkCardProps =
	| {
			variant: "action";
			title: string;
			desc: string;
			href: string;
			icon: LucideIcon;
	  }
	| {
			variant: "contribute";
			title: string;
			desc: string;
			icon: LucideIcon;
			href?: string;
	  }
	| { variant: "section"; section: NavigationSection }
	| {
			variant: "bento";
			children: React.ReactNode;
			className?: string;
			href?: string;
	  };

export const LinkCard = (props: LinkCardProps) => {
	switch (props.variant) {
		case "action": {
			const { title, desc, href, icon: Icon } = props;
			return (
				<Link href={href} className="block group">
					<div className="h-full p-6 rounded-xl border border-zinc-200 bg-white dark:bg-zinc-900/40 dark:border-zinc-800 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700">
						<Icon className="w-6 h-6 mb-4 text-zinc-500 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors" />
						<h4 className="font-medium text-zinc-900 dark:text-white mb-1 flex items-center gap-2">
							{title}
							<ChevronRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
						</h4>
						<p className="text-sm text-zinc-500 dark:text-zinc-400">{desc}</p>
					</div>
				</Link>
			);
		}
		case "contribute": {
			const { title, desc, icon: Icon, href } = props;
			const Content = (
				<div className="h-full p-6 rounded-xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700">
					<Icon className="w-6 h-6 mb-4 text-zinc-500 dark:text-zinc-400" />
					<h4 className="font-medium text-zinc-900 dark:text-white mb-2">
						{title}
					</h4>
					<p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
						{desc}
					</p>
				</div>
			);

			if (href) {
				return (
					<Link
						href={href}
						target="_blank"
						rel="noopener noreferrer"
						className="block group h-full"
					>
						<div className="h-full">{Content}</div>
					</Link>
				);
			}

			return <div className="h-full">{Content}</div>;
		}
		case "section": {
			const { section } = props;
			const Icon = section.icon;
			return (
				<Link
					href={section.href}
					className="group/item flex items-center gap-4 rounded-xl p-3 -mx-3 transition-colors hover:bg-zinc-100 dark:hover:bg-white/10"
				>
					<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 transition-colors group-hover/item:bg-blue-600 group-hover/item:text-white dark:bg-zinc-800 dark:text-white dark:group-hover/item:bg-blue-500">
						{Icon && <Icon className="h-5 w-5" />}
					</div>
					<div className="flex flex-col overflow-hidden">
						<span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
							{section.title}
						</span>
						<span className="truncate text-xs text-zinc-500 dark:text-zinc-400">
							{section.description}
						</span>
					</div>
					<ArrowRight className="ml-auto h-4 w-4 -translate-x-2 opacity-0 transition-all group-hover/item:translate-x-0 group-hover/item:opacity-100 text-blue-600 dark:text-blue-400" />
				</Link>
			);
		}
		case "bento": {
			const { children, className, href } = props;
			const cardContent = (
				<>
					<div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100 dark:from-blue-900/10" />

					<div className="relative z-10 h-full flex flex-col">{children}</div>
				</>
			);

			return (
				<div className={cn("relative group h-full", className)}>
					{href ? (
						<Link
							href={href}
							className="block h-full w-full overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/5 dark:border-white/10 dark:bg-[#111] dark:hover:shadow-blue-500/10"
						>
							{cardContent}
						</Link>
					) : (
						<div className="block h-full w-full overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/5 dark:border-white/10 dark:bg-[#111] dark:hover:shadow-blue-500/10">
							{cardContent}
						</div>
					)}
				</div>
			);
		}
	}
};
