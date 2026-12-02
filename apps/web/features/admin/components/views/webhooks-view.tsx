"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { Badge, Button, Checkbox, Input, Label, Switch } from "@workspace/ui";
import { useAction, useMutation, useQuery } from "convex/react";
import { Webhook } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { describeError, logger } from "@/lib/logger";

const WEBHOOK_EVENTS = [
	"conversation.created",
	"conversation.escalated",
	"conversation.resolved",
	"message.created",
	"rating.created",
	"handoff.created",
] as const;
type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

export const WebhooksView = () => {
	const myRole = useQuery(api.private.memberships.myRole);
	const isAdmin = myRole?.isAdmin === true;
	const endpoints = useQuery(api.private.webhooks.list, isAdmin ? {} : "skip");
	const upsert = useAction(api.private.webhooks.upsert);
	const remove = useMutation(api.private.webhooks.remove);

	const [editingId, setEditingId] = useState<Id<"webhookEndpoints"> | null>(
		null,
	);
	const [name, setName] = useState("");
	const [url, setUrl] = useState("");
	const [secret, setSecret] = useState("");
	const [events, setEvents] = useState<WebhookEvent[]>([]);
	const [active, setActive] = useState(true);
	const [saving, setSaving] = useState(false);
	const [revealedSecret, setRevealedSecret] = useState<string | null>(null);

	const resetForm = () => {
		setEditingId(null);
		setName("");
		setUrl("");
		setSecret("");
		setEvents([]);
		setActive(true);
	};

	const toggleEvent = (event: WebhookEvent) => {
		setEvents((prev) =>
			prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event],
		);
	};

	const onSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (url.trim().length === 0) {
			toast.error("Enter a webhook URL");
			return;
		}
		setSaving(true);
		try {
			const result = await upsert({
				...(editingId ? { endpointId: editingId } : {}),
				...(name.trim() ? { name: name.trim() } : {}),
				url: url.trim(),
				...(secret.trim() ? { secret: secret.trim() } : {}),
				events,
				active,
			});
			if (result.generatedSecret) {
				setRevealedSecret(result.generatedSecret);
				toast.success("Webhook saved. Copy your signing secret.");
			} else {
				toast.success("Webhook saved");
			}
			resetForm();
		} catch (error) {
			logger.error("webhook save failed", { error: describeError(error) });
			toast.error("Could not save webhook");
		} finally {
			setSaving(false);
		}
	};

	const onEdit = (endpoint: NonNullable<typeof endpoints>[number]) => {
		setEditingId(endpoint._id);
		setName(endpoint.name ?? "");
		setUrl(endpoint.url);
		setSecret("");
		setEvents(endpoint.events as WebhookEvent[]);
		setActive(endpoint.active);
	};

	const onRemove = async (endpointId: Id<"webhookEndpoints">) => {
		if (saving) return;
		setSaving(true);
		try {
			await remove({ endpointId });
			toast.success("Webhook removed");
		} catch (error) {
			logger.error("webhook remove failed", { error: describeError(error) });
			toast.error("Could not remove webhook");
		} finally {
			setSaving(false);
		}
	};

	if (myRole === undefined) {
		return <div className="p-6 text-muted-foreground text-sm">Loading…</div>;
	}

	if (!isAdmin) {
		return (
			<div className="p-6">
				<div className="flex items-center gap-2">
					<Webhook className="h-5 w-5" />
					<h1 className="font-semibold text-lg">Webhooks</h1>
				</div>
				<p className="mt-2 text-muted-foreground text-sm">
					Only admins can manage webhooks.
				</p>
			</div>
		);
	}

	return (
		<div className="space-y-8 p-6">
			<div className="flex items-center gap-2">
				<Webhook className="h-5 w-5" />
				<h1 className="font-semibold text-lg">Webhooks</h1>
			</div>

			{revealedSecret ? (
				<div className="rounded-lg border border-border p-3 text-sm">
					<p className="font-medium">Signing secret</p>
					<p className="mt-1 break-all font-mono text-xs">{revealedSecret}</p>
					<p className="mt-2 text-muted-foreground text-xs">
						Copy it now. It will not be shown again. Use it to verify the
						X-Askly-Signature header.
					</p>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => setRevealedSecret(null)}
					>
						Dismiss
					</Button>
				</div>
			) : null}

			<form className="space-y-4" onSubmit={onSubmit}>
				<div className="grid gap-3 sm:grid-cols-2">
					<div className="space-y-1">
						<Label htmlFor="webhook-name">Name</Label>
						<Input
							id="webhook-name"
							placeholder="e.g. Slack alerts"
							value={name}
							disabled={saving}
							onChange={(e) => setName(e.target.value)}
						/>
					</div>
					<div className="space-y-1">
						<Label htmlFor="webhook-url">Endpoint URL</Label>
						<Input
							id="webhook-url"
							placeholder="https://example.com/hooks/askly"
							value={url}
							disabled={saving}
							onChange={(e) => setUrl(e.target.value)}
						/>
					</div>
				</div>

				<div className="space-y-1">
					<Label htmlFor="webhook-secret">Signing secret</Label>
					<Input
						id="webhook-secret"
						placeholder={
							editingId
								? "Leave blank to keep current secret"
								: "Leave blank to generate one"
						}
						value={secret}
						disabled={saving}
						onChange={(e) => setSecret(e.target.value)}
					/>
				</div>

				<div className="space-y-2">
					<Label>Events (none selected = all events)</Label>
					<div className="grid gap-2 sm:grid-cols-2">
						{WEBHOOK_EVENTS.map((event) => (
							<label
								key={event}
								className="flex items-center gap-2 text-sm"
								htmlFor={`event-${event}`}
							>
								<Checkbox
									id={`event-${event}`}
									checked={events.includes(event)}
									disabled={saving}
									onCheckedChange={() => toggleEvent(event)}
								/>
								{event}
							</label>
						))}
					</div>
				</div>

				<div className="flex items-center gap-2">
					<Switch
						checked={active}
						disabled={saving}
						onCheckedChange={setActive}
						id="webhook-active"
					/>
					<Label htmlFor="webhook-active">Active</Label>
				</div>

				<div className="flex gap-2">
					<Button type="submit" disabled={saving}>
						{editingId ? "Update webhook" : "Add webhook"}
					</Button>
					{editingId ? (
						<Button type="button" variant="ghost" onClick={resetForm}>
							Cancel
						</Button>
					) : null}
				</div>
			</form>

			<div className="space-y-2">
				{(endpoints ?? []).map((endpoint) => (
					<div
						key={endpoint._id}
						className="rounded-lg border border-border p-3 text-sm"
					>
						<div className="flex items-center justify-between gap-2">
							<div className="space-x-2">
								<span className="font-medium">
									{endpoint.name ?? endpoint.url}
								</span>
								{endpoint.name ? (
									<span className="text-muted-foreground">{endpoint.url}</span>
								) : null}
								<Badge variant={endpoint.active ? "secondary" : "outline"}>
									{endpoint.active ? "active" : "paused"}
								</Badge>
							</div>
							<div className="flex gap-1">
								<Button
									type="button"
									variant="ghost"
									disabled={saving}
									onClick={() => onEdit(endpoint)}
								>
									Edit
								</Button>
								<Button
									type="button"
									variant="ghost"
									disabled={saving}
									onClick={() => onRemove(endpoint._id)}
								>
									Remove
								</Button>
							</div>
						</div>
						<p className="mt-1 text-muted-foreground text-xs">
							{endpoint.events.length === 0
								? "All events"
								: endpoint.events.join(", ")}
						</p>
					</div>
				))}
				{endpoints !== undefined && endpoints.length === 0 ? (
					<p className="text-muted-foreground text-sm">No webhooks yet.</p>
				) : null}
			</div>
		</div>
	);
};
