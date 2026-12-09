import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "../lib/utils";

const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 disabled:active:scale-100 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
	{
		variants: {
			variant: {
				default:
					"bg-primary text-primary-foreground shadow-2xs hover:bg-primary-hover active:bg-primary-focus",
				destructive:
					"bg-destructive text-destructive-foreground shadow-2xs hover:bg-destructive/90 focus-visible:ring-destructive/30",
				outline:
					"border border-border bg-surface-1 text-foreground hover:bg-surface-2 hover:border-hairline-strong",
				secondary:
					"border border-border bg-surface-2 text-secondary-foreground hover:bg-surface-3 hover:border-hairline-strong",
				ghost: "text-foreground hover:bg-surface-2",
				link: "text-link-accent underline-offset-4 hover:underline active:scale-100",
				transparent: "bg-transparent text-primary-foreground hover:bg-white/10",
				tertiary:
					"border border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/18",
				warning:
					"border border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300 hover:bg-amber-500/18",
			},
			size: {
				default: "h-9 px-3.5 py-2 has-[>svg]:px-3",
				sm: "h-8 rounded-md gap-1.5 px-3 text-xs has-[>svg]:px-2.5",
				lg: "h-10 rounded-md px-5 has-[>svg]:px-4",
				icon: "size-9",
				"icon-sm": "size-8",
				"icon-lg": "size-10",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

function Button({
	className,
	variant,
	size,
	asChild = false,
	...props
}: React.ComponentProps<"button"> &
	VariantProps<typeof buttonVariants> & {
		asChild?: boolean;
	}) {
	const Comp = asChild ? Slot : "button";

	return (
		<Comp
			data-slot="button"
			className={cn(buttonVariants({ variant, size, className }))}
			{...props}
		/>
	);
}

export { Button, buttonVariants };
