"use client";

import { Button } from "@workspace/ui";
import { Copy, Trash2 } from "lucide-react";

export const WebhookEndpointRow = ({
	name,
	url,
	events,
	active,
	disabled,
	busy,
	onCopyUrl,
	onEdit,
	onRemove,
	onToggle,
}: {
	name: string | null;
	url: string;
	events: string[];
	active: boolean;
	disabled: boolean;
	busy: boolean;
	onCopyUrl: () => void;
	onEdit: () => void;
	onRemove: () => void;
	onToggle: (next: boolean) => void;
}) => {
	const label = name ?? url;

	return (
		<li className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 sm:px-5">
			<div className="min-w-0 flex-1">
				<div className="flex flex-wrap items-center gap-2">
					<span className="truncate text-sm font-medium text-foreground">
						{name ?? "Unnamed endpoint"}
					</span>
					<span
						className={`inline-flex items-center gap-1.5 text-[11px] ${
							active ? "text-success" : "text-ink-subtle"
						}`}
					>
						<span
							className={`size-1.5 rounded-full ${
								active ? "bg-success" : "bg-ink-tertiary"
							}`}
						/>
						{active ? "active" : "paused"}
					</span>
				</div>
				<div className="mt-1 flex items-center gap-1">
					<span
						className="min-w-0 truncate font-mono text-xs text-link-accent"
						title={url}
					>
						{url}
					</span>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						aria-label={`Copy URL for ${label}`}
						className="shrink-0 text-ink-subtle hover:text-foreground"
						onClick={onCopyUrl}
					>
						<Copy className="size-3.5" strokeWidth={1.5} />
					</Button>
				</div>
				<p className="mt-1 truncate font-mono text-[11px] text-ink-subtle">
					{events.length === 0 ? "All events" : events.join(", ")}
				</p>
			</div>
			<div className="flex items-center gap-1">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					aria-pressed={active}
					disabled={disabled || busy}
					onClick={() => onToggle(!active)}
				>
					{active ? "Pause" : "Enable"}
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={disabled}
					onClick={onEdit}
				>
					Edit
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					aria-label={`Remove ${label}`}
					className="text-ink-subtle hover:text-error"
					disabled={disabled}
					onClick={onRemove}
				>
					<Trash2 className="size-3.5" strokeWidth={1.5} />
				</Button>
			</div>
		</li>
	);
};
