import type { LucideIcon } from "lucide-react";
import { Check, Settings } from "lucide-react";
import type React from "react";
import { CodeBlock } from "./code-block";

export type InfoCardProps =
	| { variant: "intro"; title: string; description: string; icon: LucideIcon }
	| {
			variant: "detail";
			title: string;
			icon: LucideIcon;
			children: React.ReactNode;
	  }
	| {
			variant: "api";
			title: string;
			description?: string;
			label?: string;
			children: React.ReactNode;
	  }
	| { variant: "checklist"; title: string; items: string[] }
	| {
			variant: "config";
			title: string;
			items: { key: string; desc: React.ReactNode }[];
	  }
	| {
			variant: "stack";
			title: string;
			items: { label: string; desc: string }[];
	  }
	| {
			variant: "component";
			title: string;
			desc: string;
			icon: LucideIcon;
			items: string[];
	  }
	| { variant: "method"; name: string; desc: string }
	| {
			variant: "spec";
			title: string;
			description: string;
			icon: LucideIcon;
	  }
	| {
			variant: "table";
			params: {
				name: string;
				type: string;
				desc: string;
				required?: boolean;
			}[];
	  }
	| { variant: "heading"; icon?: LucideIcon; children: React.ReactNode }
	| { variant: "code"; code: string; filename?: string };

export const InfoCard = (props: InfoCardProps) => {
	switch (props.variant) {
		case "intro": {
			const { title, description, icon: Icon } = props;
			return (
				<div className="p-6 rounded-2xl border bg-white dark:bg-zinc-900/20 hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors">
					<div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-4 text-zinc-900 dark:text-white">
						<Icon className="w-5 h-5" />
					</div>
					<h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-2">
						{title}
					</h3>
					<p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
						{description}
					</p>
				</div>
			);
		}
		case "detail": {
			const { title, icon: Icon, children } = props;
			return (
				<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 backdrop-blur-sm transition-all duration-300 h-full">
					<div className="flex items-center gap-2 mb-4 text-zinc-900 dark:text-white">
						<Icon className="w-5 h-5 text-zinc-500" />
						<h4 className="font-medium">{title}</h4>
					</div>
					<div className="text-sm text-zinc-600 dark:text-zinc-400">
						{children}
					</div>
				</div>
			);
		}
		case "api": {
			const { title, description, label, children } = props;
			return (
				<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 transition-all duration-300 mb-8">
					<div className="flex items-center justify-between mb-4">
						<h3 className="text-lg font-medium text-zinc-900 dark:text-white font-mono">
							{title}
						</h3>
						{label && (
							<span className="px-2 py-1 text-xs font-medium rounded-md bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
								{label}
							</span>
						)}
					</div>
					{description && (
						<p className="text-zinc-600 dark:text-zinc-400 mb-6 leading-relaxed">
							{description}
						</p>
					)}
					{children}
				</div>
			);
		}
		case "checklist": {
			const { title, items } = props;
			return (
				<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
					<h4 className="font-medium text-zinc-900 dark:text-white mb-4">
						{title}
					</h4>
					<ul className="space-y-3">
						{items.map((item) => (
							<li
								key={item}
								className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400"
							>
								<div className="mt-0.5 p-0.5 rounded border border-zinc-300 dark:border-zinc-700">
									<Check className="w-3 h-3 text-transparent" />{" "}
								</div>
								<span className="font-mono text-xs">{item}</span>
							</li>
						))}
					</ul>
				</div>
			);
		}
		case "config": {
			const { title, items } = props;
			return (
				<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
					<h4 className="font-medium text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
						<Settings className="w-4 h-4 text-zinc-400" />
						{title}
					</h4>
					<ul className="space-y-4">
						{items.map((item) => (
							<li key={item.key} className="flex flex-col gap-1 text-sm">
								<span className="font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-200 bg-zinc-200 dark:bg-zinc-800 px-2 py-1 rounded w-fit">
									{item.key}
								</span>
								<span className="text-zinc-600 dark:text-zinc-400 pl-1">
									{item.desc}
								</span>
							</li>
						))}
					</ul>
				</div>
			);
		}
		case "stack": {
			const { title, items } = props;
			return (
				<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 backdrop-blur-sm transition-all duration-300">
					<h4 className="font-medium text-zinc-900 dark:text-white mb-4">
						{title}
					</h4>
					<ul className="space-y-3">
						{items.map((item) => (
							<li
								key={item.label}
								className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400"
							>
								<div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600 shrink-0" />
								<div className="flex flex-col">
									<span className="font-medium text-zinc-900 dark:text-zinc-200">
										{item.label}
									</span>
									<span className="text-xs opacity-70">{item.desc}</span>
								</div>
							</li>
						))}
					</ul>
				</div>
			);
		}
		case "component": {
			const { title, desc, icon: Icon, items } = props;
			return (
				<div className="p-6 rounded-xl border border-zinc-200 bg-white dark:bg-zinc-900/40 dark:border-zinc-800">
					<Icon className="w-6 h-6 mb-4 text-zinc-500 dark:text-zinc-400" />
					<h4 className="font-medium text-zinc-900 dark:text-white mb-2">
						{title}
					</h4>
					<p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4 leading-relaxed">
						{desc}
					</p>
					<div className="space-y-2">
						{items.map((item) => (
							<div
								key={item}
								className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 font-mono"
							>
								<div className="w-1 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
								{item}
							</div>
						))}
					</div>
				</div>
			);
		}
		case "method": {
			const { name, desc } = props;
			return (
				<div className="p-4 rounded-lg border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
					<code className="text-sm font-semibold text-blue-600 dark:text-blue-400">
						{name}
					</code>
					<p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
						{desc}
					</p>
				</div>
			);
		}
		case "spec": {
			const { title, description, icon: Icon } = props;
			return (
				<div className="group flex items-start gap-4 p-4 rounded-xl border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 hover:bg-white dark:hover:bg-zinc-900/50 transition-all duration-200">
					<div className="mt-1 text-zinc-400 group-hover:text-blue-500 transition-colors">
						<Icon className="w-5 h-5" />
					</div>
					<div>
						<h4 className="text-sm font-medium text-zinc-900 dark:text-white mb-1">
							{title}
						</h4>
						<p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
							{description}
						</p>
					</div>
				</div>
			);
		}
		case "table": {
			const { params } = props;
			return (
				<div className="mt-6 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
					<table className="w-full text-sm text-left">
						<thead className="bg-zinc-100 dark:bg-zinc-900/50">
							<tr>
								<th className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-200 border-b border-zinc-200 dark:border-zinc-800">
									Property
								</th>
								<th className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-200 border-b border-zinc-200 dark:border-zinc-800">
									Type
								</th>
								<th className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-200 border-b border-zinc-200 dark:border-zinc-800">
									Description
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-zinc-900/20">
							{params.map((row) => (
								<tr key={row.name}>
									<td className="px-4 py-3 font-mono text-zinc-700 dark:text-zinc-300">
										{row.name}
										{row.required && (
											<span className="ml-2 text-red-500 text-xs">*</span>
										)}
									</td>
									<td className="px-4 py-3 text-blue-600 dark:text-blue-400 font-mono text-xs">
										{row.type}
									</td>
									<td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
										{row.desc}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			);
		}
		case "heading": {
			const { icon: Icon, children } = props;
			return (
				<div className="flex items-center gap-3 mb-6">
					{Icon && <Icon className="w-5 h-5 text-zinc-400" />}
					<h2 className="text-2xl font-medium tracking-tight text-zinc-900 dark:text-white">
						{children}
					</h2>
				</div>
			);
		}
		case "code": {
			const { code, filename } = props;
			return <CodeBlock code={code} filename={filename} />;
		}
	}
};
