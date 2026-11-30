import type React from "react";

export type StepCardProps = {
	variant: "timeline";
	number: string;
	title: string;
	children: React.ReactNode;
};

export const StepCard = ({ number, title, children }: StepCardProps) => (
	<div className="relative pl-12 pb-12 border-l border-zinc-200 dark:border-zinc-800 last:pb-0 last:border-l-0">
		<div className="absolute -left-[17px] top-0 flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 bg-white text-sm font-mono font-medium text-zinc-500 shadow-sm dark:border-zinc-800 dark:bg-black dark:text-zinc-400">
			{number}
		</div>
		<h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">
			{title}
		</h3>
		<div className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
			{children}
		</div>
	</div>
);
