import type { LucideIcon } from "lucide-react";
import { CheckCircle2 } from "lucide-react";
import type React from "react";

export type FeatureCardProps =
	| {
			variant: "points";
			title: string;
			description: string;
			icon: LucideIcon;
			points: string[];
	  }
	| {
			variant: "prereq";
			title: string;
			icon: LucideIcon;
			items: { label: string; sub?: string; href?: string }[];
	  }
	| { variant: "stack-category"; category: string; items: string[] }
	| { variant: "bullet"; children: React.ReactNode }
	| { variant: "guideline"; label: string }
	| { variant: "check"; text: string }
	| { variant: "config-row"; label: string; value?: string; desc: string };

export const FeatureCard = (props: FeatureCardProps) => {
	switch (props.variant) {
		case "points": {
			const { title, description, icon: Icon, points } = props;
			return (
				<div className="h-full p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 backdrop-blur-sm transition-all duration-300">
					<div className="w-10 h-10 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center mb-5 shadow-sm">
						<Icon className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />
					</div>

					<h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-2">
						{title}
					</h3>
					<p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed mb-6">
						{description}
					</p>

					<ul className="space-y-3">
						{points.map((point) => (
							<li
								key={point}
								className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400"
							>
								<div className="mt-1.5 w-1 h-1 rounded-full bg-blue-500 shrink-0" />
								<span>{point}</span>
							</li>
						))}
					</ul>
				</div>
			);
		}
		case "prereq": {
			const { title, icon: Icon, items } = props;
			return (
				<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 backdrop-blur-sm transition-all duration-300">
					<div className="flex items-center gap-2 mb-4 text-zinc-900 dark:text-white">
						<Icon className="w-5 h-5" />
						<h4 className="font-medium">{title}</h4>
					</div>
					<ul className="space-y-3">
						{items.map((item) => (
							<li
								key={item.label}
								className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400"
							>
								<div className="mt-1 w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600 shrink-0" />
								<div className="flex flex-col">
									<span className="font-medium text-zinc-900 dark:text-zinc-200">
										{item.label}
										{item.href && (
											<a
												href={item.href}
												target="_blank"
												rel="noopener"
												className="ml-1 text-blue-600 hover:underline dark:text-blue-400"
											>
												↗
											</a>
										)}
									</span>
									{item.sub && (
										<span className="text-xs opacity-70">{item.sub}</span>
									)}
								</div>
							</li>
						))}
					</ul>
				</div>
			);
		}
		case "stack-category": {
			const { category, items } = props;
			return (
				<div className="p-5 rounded-xl border bg-zinc-50/50 dark:bg-zinc-900/20">
					<h4 className="text-sm font-medium text-zinc-900 dark:text-white mb-3 uppercase tracking-wider opacity-80">
						{category}
					</h4>
					<ul className="space-y-2">
						{items.map((item) => (
							<li
								key={item}
								className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400"
							>
								<div className="w-1 h-1 rounded-full bg-blue-500" />
								{item}
							</li>
						))}
					</ul>
				</div>
			);
		}
		case "bullet": {
			const { children } = props;
			return (
				<div className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
					<div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600 shrink-0" />
					<span className="leading-relaxed">{children}</span>
				</div>
			);
		}
		case "guideline": {
			const { label } = props;
			return (
				<div className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
					<div className="mt-1 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
					<span className="font-medium text-zinc-900 dark:text-zinc-200">
						{label}
					</span>
				</div>
			);
		}
		case "check": {
			const { text } = props;
			return (
				<div className="flex items-start gap-3 p-4 rounded-xl border border-zinc-200 bg-white dark:bg-zinc-900/40 dark:border-zinc-800">
					<div className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400 shrink-0">
						<CheckCircle2 className="h-3.5 w-3.5" />
					</div>
					<p className="text-sm text-zinc-600 dark:text-zinc-300">{text}</p>
				</div>
			);
		}
		case "config-row": {
			const { label, value, desc } = props;
			return (
				<div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 p-4 border-b last:border-0 border-zinc-100 dark:border-zinc-800">
					<div className="min-w-[180px]">
						<code className="text-sm font-semibold text-zinc-900 dark:text-zinc-200">
							{label}
						</code>
						{value && (
							<p className="text-xs text-zinc-400 mt-1 font-mono">{value}</p>
						)}
					</div>
					<p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
						{desc}
					</p>
				</div>
			);
		}
	}
};
