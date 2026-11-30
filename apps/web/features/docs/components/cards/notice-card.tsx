import {
	AlertCircle,
	Info,
	Lightbulb,
	type LucideIcon,
	Server,
	ShieldAlert,
} from "lucide-react";
import type React from "react";

export type NoticeCardProps =
	| {
			variant: "alert";
			tone?: "info" | "tip" | "warning";
			title?: string;
			children: React.ReactNode;
	  }
	| {
			variant: "callout";
			tone?: "info" | "warning";
			children: React.ReactNode;
	  }
	| {
			variant: "box";
			icon: LucideIcon;
			title: string;
			children: React.ReactNode;
	  }
	| {
			variant: "problem";
			title: string;
			description: string;
			icon: LucideIcon;
	  }
	| {
			variant: "solution";
			title: string;
			severity?: "default" | "warning";
			children: React.ReactNode;
	  };

export const NoticeCard = (props: NoticeCardProps) => {
	switch (props.variant) {
		case "alert": {
			const { tone = "info", title, children } = props;
			const styles = {
				info: "bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/30 text-blue-700 dark:text-blue-300",
				tip: "bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-300",
				warning:
					"bg-amber-50/50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-900/30 text-amber-700 dark:text-amber-300",
			};
			const icons: Record<"info" | "tip" | "warning", LucideIcon> = {
				info: Info,
				tip: Lightbulb,
				warning: AlertCircle,
			};
			const Icon = icons[tone];

			return (
				<div
					className={`mt-4 p-4 rounded-lg border flex gap-3 ${styles[tone]}`}
				>
					<Icon className="w-5 h-5 shrink-0" />
					<div className="space-y-1">
						{title && <p className="text-sm font-medium opacity-90">{title}</p>}
						<div className="text-sm leading-relaxed">{children}</div>
					</div>
				</div>
			);
		}
		case "callout": {
			const { tone = "info", children } = props;
			const styles =
				tone === "warning"
					? "bg-yellow-50/50 border-yellow-200 text-yellow-900 dark:bg-yellow-900/10 dark:border-yellow-900/30 dark:text-yellow-200"
					: "bg-blue-50/50 border-blue-200 text-blue-900 dark:bg-blue-900/10 dark:border-blue-900/30 dark:text-blue-200";
			const Icon = tone === "warning" ? AlertCircle : Server;

			return (
				<div className={`p-4 rounded-lg border flex gap-3 ${styles} my-4`}>
					<Icon className="w-5 h-5 shrink-0 opacity-70" />
					<div className="text-sm leading-relaxed">{children}</div>
				</div>
			);
		}
		case "box": {
			const { icon: Icon, title, children } = props;
			return (
				<div className="p-4 rounded-lg bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 flex gap-3">
					<Icon className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
					<div className="space-y-1">
						<h4 className="text-sm font-medium text-blue-900 dark:text-blue-200">
							{title}
						</h4>
						<div className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
							{children}
						</div>
					</div>
				</div>
			);
		}
		case "problem": {
			const { title, description, icon: Icon } = props;
			return (
				<div className="flex gap-4 p-5 rounded-xl border border-red-100 bg-red-50/30 dark:bg-red-400/10 dark:border-red-900/30 transition-all">
					<div className="shrink-0 mt-1">
						<Icon className="w-5 h-5 text-red-500/80 dark:text-red-400" />
					</div>
					<div>
						<h4 className="font-medium text-zinc-900 dark:text-zinc-200 text-sm mb-1">
							{title}
						</h4>
						<p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
							{description}
						</p>
					</div>
				</div>
			);
		}
		case "solution": {
			const { title, severity = "default", children } = props;
			return (
				<div
					className={`p-6 rounded-2xl border transition-all duration-300 ${
						severity === "warning"
							? "border-orange-200 bg-orange-50/30 dark:border-orange-900/30 dark:bg-orange-900/10"
							: "border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800"
					}`}
				>
					<div className="flex items-center gap-2 mb-4">
						{severity === "warning" ? (
							<AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
						) : (
							<ShieldAlert className="w-5 h-5 text-zinc-500 dark:text-zinc-400" />
						)}
						<h4 className="font-medium text-zinc-900 dark:text-white">
							{title}
						</h4>
					</div>
					<div className="text-sm text-zinc-600 dark:text-zinc-400 space-y-3">
						{children}
					</div>
				</div>
			);
		}
	}
};
