"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { Button } from "@workspace/ui";
import { useAction, useMutation, useQuery } from "convex/react";
import { Copy, Webhook } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { describeError, logger } from "@/lib/logger";
import {
	WebhookEndpointForm,
	type WebhookEvent,
} from "../webhook-endpoint-form";
import { WebhookEndpointRow } from "../webhook-endpoint-row";

const page =
	"min-h-svh w-full bg-canvas text-foreground selection:bg-primary/15 selection:text-foreground";
const wrap = "mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8";
const panel = "overflow-hidden rounded-lg border border-hairline bg-surface-1";
const panelHead =
	"flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline px-4 py-3 sm:px-5";
const hint = "text-xs text-ink-subtle";

const copyText = async (value: string, label: string) => {
	if (!navigator.clipboard) {
		toast.error("Clipboard unavailable");
		return;
	}
	try {
		await navigator.clipboard.writeText(value);
		toast.success(`${label} copied`);
	} catch (error) {
		logger.error("clipboard copy failed", { error: describeError(error) });
		toast.error("Could not copy");
	}
};

const WebhooksHeader = ({ role }: { role: string }) => (
	<header className="mb-8 flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
		<div className="flex items-start gap-3">
			<div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-1 text-ink-muted">
				<Webhook className="size-4" strokeWidth={1.5} />
			</div>
			<div className="min-w-0">
				<h1 className="text-2xl font-semibold tracking-tight text-foreground">
					Webhooks
				</h1>
				<p className="mt-1 max-w-xl text-sm text-ink-subtle">
					Send conversation and rating events to your own endpoints. Signing
					secrets are shown once.
				</p>
			</div>
		</div>
		<span className="w-fit rounded-md border border-hairline bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink-muted">
			{role}
		</span>
	</header>
);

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
	const [togglingId, setTogglingId] = useState<Id<"webhookEndpoints"> | null>(
		null,
	);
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

	const onToggle = async (
		endpoint: NonNullable<typeof endpoints>[number],
		next: boolean,
	) => {
		if (saving || togglingId) return;
		setTogglingId(endpoint._id);
		try {
			await upsert({
				endpointId: endpoint._id,
				...(endpoint.name ? { name: endpoint.name } : {}),
				url: endpoint.url,
				events: endpoint.events as WebhookEvent[],
				active: next,
			});
			toast.success(next ? "Webhook enabled" : "Webhook paused");
		} catch (error) {
			logger.error("webhook toggle failed", { error: describeError(error) });
			toast.error("Could not update webhook");
		} finally {
			setTogglingId(null);
		}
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
		return (
			<div className="min-h-svh w-full bg-canvas">
				<div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
					<div className="h-24 animate-pulse rounded-lg bg-surface-2" />
				</div>
			</div>
		);
	}

	if (!isAdmin) {
		return (
			<div className={page}>
				<div className={wrap}>
					<WebhooksHeader role={myRole.role} />
					<div className="flex items-start gap-3 rounded-lg border border-hairline bg-surface-1 px-4 py-4 text-sm text-ink-subtle">
						<Webhook
							className="mt-0.5 size-4 shrink-0 text-ink-tertiary"
							strokeWidth={1.5}
						/>
						<p>Only admins can manage webhooks.</p>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className={page}>
			<div className={wrap}>
				<WebhooksHeader role={myRole.role} />

				{revealedSecret ? (
					<div className="mb-6 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-sm font-medium text-warning">Signing secret</p>
							<div className="flex items-center gap-1">
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={() =>
										void copyText(revealedSecret, "Signing secret")
									}
								>
									<Copy className="size-3.5" strokeWidth={1.5} />
									Copy
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={() => setRevealedSecret(null)}
								>
									Dismiss
								</Button>
							</div>
						</div>
						<p className="mt-2 break-all font-mono text-xs text-foreground">
							{revealedSecret}
						</p>
						<p className={`mt-1 ${hint}`}>
							Copy it now. It will not be shown again. Use it to verify the
							X-Askly-Signature header.
						</p>
					</div>
				) : null}

				<WebhookEndpointForm
					editingId={editingId}
					name={name}
					url={url}
					secret={secret}
					events={events}
					active={active}
					saving={saving}
					onNameChange={setName}
					onUrlChange={setUrl}
					onSecretChange={setSecret}
					onEventToggle={toggleEvent}
					onActiveChange={setActive}
					onSubmit={onSubmit}
					onCancel={resetForm}
				/>

				<section className={`mt-6 ${panel}`}>
					<header className={panelHead}>
						<h2 className="text-sm font-medium text-foreground">Endpoints</h2>
						<span className="text-xs tabular-nums text-ink-subtle">
							{endpoints?.length ?? 0} configured
						</span>
					</header>
					{endpoints === undefined ? (
						<p className="px-4 py-4 text-sm text-ink-subtle sm:px-5">
							Loading endpoints…
						</p>
					) : endpoints.length === 0 ? (
						<p className="px-4 py-4 text-sm text-ink-subtle sm:px-5">
							No webhooks yet.
						</p>
					) : (
						<ul className="divide-y divide-hairline">
							{endpoints.map((endpoint) => (
								<WebhookEndpointRow
									key={endpoint._id}
									name={endpoint.name}
									url={endpoint.url}
									events={endpoint.events}
									active={endpoint.active}
									disabled={saving}
									busy={togglingId === endpoint._id}
									onCopyUrl={() => void copyText(endpoint.url, "Endpoint URL")}
									onEdit={() => onEdit(endpoint)}
									onRemove={() => void onRemove(endpoint._id)}
									onToggle={(next) => void onToggle(endpoint, next)}
								/>
							))}
						</ul>
					)}
				</section>
			</div>
		</div>
	);
};
