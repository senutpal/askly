"use client";

import { cn } from "@workspace/ui/lib/utils";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import type { IntegrationId } from "../constants";

interface IntegrationCardProps {
	id: IntegrationId;
	title: string;
	icon: string;
	description?: string;
	onClick: () => void;
	index: number;
}

export const IntegrationCard = ({
	title,
	icon,
	description,
	onClick,
}: IntegrationCardProps) => {
	return (
		<div className="group relative h-full">
			<button
				type="button"
				onClick={onClick}
				className={cn(
					"relative flex h-full w-full flex-col items-start gap-4 overflow-hidden rounded-xl border border-hairline bg-surface-1 p-5 text-left",
					"transition-[background-color,border-color,transform] duration-150",
					"hover:border-hairline-strong hover:bg-surface-2 active:scale-[0.99]",
				)}
			>
				<div className="flex w-full items-start justify-between">
					<div className="flex size-12 items-center justify-center rounded-lg border border-hairline bg-surface-2">
						<Image
							src={icon}
							alt={title}
							width={32}
							height={32}
							className="size-8 object-contain"
						/>
					</div>
					<div className="flex size-7 items-center justify-center rounded-md border border-hairline bg-surface-1 text-link-accent opacity-0 transition-opacity duration-150 group-hover:opacity-100">
						<ArrowRight className="size-4" aria-hidden="true" />
					</div>
				</div>

				<div className="mt-1 space-y-1.5">
					<h3 className="font-medium tracking-tight text-foreground">
						{title}
					</h3>
					<p className="text-sm leading-relaxed text-ink-subtle">
						{description ??
							`Connect ${title} to extend what your agent can do.`}
					</p>
				</div>

				<div className="absolute inset-x-0 bottom-0 h-px w-0 bg-primary transition-[width] duration-200 group-hover:w-full" />
			</button>
		</div>
	);
};
