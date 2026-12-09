import type * as React from "react";
import { cn } from "../lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
	return (
		<input
			type={type}
			data-slot="input"
			className={cn(
				"file:text-foreground placeholder:text-ink-subtle selection:bg-primary selection:text-primary-foreground bg-surface-1 border-hairline h-9 w-full min-w-0 rounded-md border px-3 py-1 text-base shadow-2xs transition-[border-color,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
				"hover:border-hairline-strong focus-visible:border-primary-focus focus-visible:ring-primary-focus/40 focus-visible:ring-2",
				"aria-invalid:ring-destructive/25 aria-invalid:border-destructive",
				className,
			)}
			{...props}
		/>
	);
}

export { Input };
