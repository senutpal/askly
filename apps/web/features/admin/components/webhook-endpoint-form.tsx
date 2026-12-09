"use client";

import type { Id } from "@workspace/backend/types";
import { Button, Checkbox, Input, Label, Switch } from "@workspace/ui";

export const WEBHOOK_EVENTS = [
	"conversation.created",
	"conversation.escalated",
	"conversation.resolved",
	"message.created",
	"rating.created",
	"handoff.created",
] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

const panel = "overflow-hidden rounded-lg border border-hairline bg-surface-1";
const panelHead =
	"flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline px-4 py-3 sm:px-5";
const hint = "text-xs text-ink-subtle";

export const WebhookEndpointForm = ({
	editingId,
	name,
	url,
	secret,
	events,
	active,
	saving,
	onNameChange,
	onUrlChange,
	onSecretChange,
	onEventToggle,
	onActiveChange,
	onSubmit,
	onCancel,
}: {
	editingId: Id<"webhookEndpoints"> | null;
	name: string;
	url: string;
	secret: string;
	events: WebhookEvent[];
	active: boolean;
	saving: boolean;
	onNameChange: (value: string) => void;
	onUrlChange: (value: string) => void;
	onSecretChange: (value: string) => void;
	onEventToggle: (event: WebhookEvent) => void;
	onActiveChange: (value: boolean) => void;
	onSubmit: (event: React.FormEvent) => void;
	onCancel: () => void;
}) => (
	<section className={panel}>
		<header className={panelHead}>
			<h2 className="text-sm font-medium text-foreground">
				{editingId ? "Edit endpoint" : "New endpoint"}
			</h2>
			{editingId ? (
				<span className="font-mono text-[11px] text-ink-subtle">
					{editingId}
				</span>
			) : null}
		</header>
		<form className="space-y-4 px-4 py-4 sm:px-5" onSubmit={onSubmit}>
			<div className="grid gap-3 sm:grid-cols-2">
				<div className="space-y-1.5">
					<Label htmlFor="webhook-name">Name</Label>
					<Input
						id="webhook-name"
						placeholder="e.g. Slack alerts"
						value={name}
						disabled={saving}
						onChange={(e) => onNameChange(e.target.value)}
					/>
				</div>
				<div className="space-y-1.5">
					<Label htmlFor="webhook-url">Endpoint URL</Label>
					<Input
						id="webhook-url"
						className="font-mono"
						placeholder="https://example.com/hooks/askly"
						value={url}
						disabled={saving}
						onChange={(e) => onUrlChange(e.target.value)}
					/>
				</div>
			</div>

			<div className="space-y-1.5">
				<Label htmlFor="webhook-secret">Signing secret</Label>
				<Input
					id="webhook-secret"
					className="font-mono"
					placeholder={
						editingId
							? "Leave blank to keep current secret"
							: "Leave blank to generate one"
					}
					value={secret}
					disabled={saving}
					onChange={(e) => onSecretChange(e.target.value)}
				/>
			</div>

			<div className="space-y-2">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<Label>Events</Label>
					<span className={hint}>none selected = all events</span>
				</div>
				<div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
					{WEBHOOK_EVENTS.map((event) => (
						<label
							key={event}
							className="flex items-center gap-2 font-mono text-[11px] text-ink-muted"
							htmlFor={`event-${event}`}
						>
							<Checkbox
								id={`event-${event}`}
								checked={events.includes(event)}
								disabled={saving}
								onCheckedChange={() => onEventToggle(event)}
							/>
							{event}
						</label>
					))}
				</div>
			</div>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-2">
					<Switch
						checked={active}
						disabled={saving}
						onCheckedChange={onActiveChange}
						id="webhook-active"
					/>
					<Label htmlFor="webhook-active">Active</Label>
				</div>
				<div className="flex items-center gap-2">
					<Button type="submit" size="sm" disabled={saving}>
						{editingId ? "Update webhook" : "Add webhook"}
					</Button>
					{editingId ? (
						<Button type="button" variant="ghost" size="sm" onClick={onCancel}>
							Cancel
						</Button>
					) : null}
				</div>
			</div>
		</form>
	</section>
);
