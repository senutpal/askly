import type { ComponentProps, HTMLAttributes } from "react";
import { cn } from "../../lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "../avatar";

export type AIMessageProps = HTMLAttributes<HTMLDivElement> & {
	from: "user" | "assistant";
};

export const AIMessage = ({ className, from, ...props }: AIMessageProps) => (
	<div
		className={cn(
			"group flex w-full items-end justify-end gap-2.5 py-2",
			from === "user" ? "is-user" : "is-assistant flex-row-reverse justify-end",
			"[&>div]:max-w-[82%]",
			className,
		)}
		{...props}
	/>
);

export type AIMessageContentProps = HTMLAttributes<HTMLDivElement>;

export const AIMessageContent = ({
	children,
	className,
	...props
}: AIMessageContentProps) => (
	<div
		className={cn(
			"break-words",
			"flex flex-col gap-2 rounded-xl border border-hairline bg-surface-2 px-3.5 py-2.5 text-sm leading-relaxed text-foreground",
			"group-[.is-user]:border-primary/40 group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground",
			className,
		)}
		{...props}
	>
		<div>{children}</div>
	</div>
);

export type AIMessageAvatarProps = ComponentProps<typeof Avatar> & {
	src: string;
	name?: string;
};

export const AIMessageAvatar = ({
	src,
	name,
	className,
	...props
}: AIMessageAvatarProps) => (
	<Avatar className={cn("size-7 border border-hairline", className)} {...props}>
		<AvatarImage alt="" className="mt-0 mb-0" src={src} />
		<AvatarFallback className="bg-surface-2 text-xs font-medium text-ink-muted">
			{name?.slice(0, 2) || "AK"}
		</AvatarFallback>
	</Avatar>
);
