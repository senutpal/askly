"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import {
	Badge,
	Button,
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
	Textarea,
} from "@workspace/ui";
import { useMutation } from "convex/react";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { FileTextIcon, RefreshCwIcon, SendIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export const ConversationHandoffPacket = ({
	conversationId,
	status,
}: {
	conversationId: Id<"conversations">;
	status?: "unresolved" | "escalated" | "resolved";
}) => {
	const packet = useQuery(api.private.handoffPackets.getForConversation, {
		conversationId,
	});

	const dirtyRef = useRef(false);
	const updateDraft = useMutation(api.private.handoffPackets.updateDraft);
	const regenerate = useMutation(api.private.handoffPackets.regenerate);
	const sendMessage = useMutation(api.private.messages.create);

	const [draft, setDraft] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [isSending, setIsSending] = useState(false);
	const [isRegenerating, setIsRegenerating] = useState(false);

	useEffect(() => {
		if (packet && !dirtyRef.current) {
			setDraft(packet.draftReply);
		}
	}, [packet]);

	if (!packet) return null;

	const handleSave = async () => {
		setIsSaving(true);
		try {
			await updateDraft({ conversationId, draftReply: draft });
			dirtyRef.current = false;
			toast.success("Draft saved");
		} catch {
			toast.error("Could not save draft");
		} finally {
			setIsSaving(false);
		}
	};

	const handleSend = async () => {
		setIsSending(true);
		try {
			await updateDraft({ conversationId, draftReply: draft });
			dirtyRef.current = false;
			await sendMessage({ conversationId, prompt: draft });
			toast.success("Draft sent");
		} catch {
			toast.error("Could not send draft");
		} finally {
			setIsSending(false);
		}
	};

	const handleRegenerate = async () => {
		setIsRegenerating(true);
		try {
			await regenerate({ conversationId });
			dirtyRef.current = false;
			toast.success("Handoff packet regenerated");
		} catch {
			toast.error("Could not regenerate packet");
		} finally {
			setIsRegenerating(false);
		}
	};

	return (
		<Card className="mx-3 my-3 gap-4 border-hairline bg-surface-1 py-4 shadow-none">
			<CardHeader className="gap-2">
				<div className="flex flex-wrap items-center gap-2">
					<CardTitle className="text-sm font-medium text-foreground">
						Warm handoff packet
					</CardTitle>
					<Badge className="border-hairline" variant="outline">
						Transcript carried over
					</Badge>
					<Badge variant="secondary">{packet.intentLabel}</Badge>
				</div>
				<CardDescription className="text-xs text-ink-subtle">
					Full visitor transcript and context are included for the operator.
					Edit the draft reply before sending.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-3">
				{packet.citations.length > 0 && (
					<div className="space-y-1.5">
						<p className="text-[11px] font-medium text-ink-subtle">
							Cited sources
						</p>
						<ul className="space-y-1.5 text-xs">
							{packet.citations.map((citation) => (
								<li
									className="rounded-md border border-hairline bg-surface-2 p-2.5"
									key={citation.id}
								>
									<div className="font-medium text-foreground">
										{citation.title}
										{citation.page ? ` (p. ${citation.page})` : ""}
									</div>
									<div className="mt-0.5 text-ink-subtle">
										{citation.snippet}
									</div>
								</li>
							))}
						</ul>
					</div>
				)}

				<Collapsible>
					<CollapsibleTrigger asChild>
						<Button size="sm" variant="ghost">
							<FileTextIcon className="size-3.5" />
							View transcript
						</Button>
					</CollapsibleTrigger>
					<CollapsibleContent>
						<pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-md border border-hairline bg-surface-2 p-2.5 text-xs text-ink-muted">
							{packet.transcript}
						</pre>
					</CollapsibleContent>
				</Collapsible>

				<div className="space-y-2">
					<label
						className="text-[11px] font-medium text-ink-subtle"
						htmlFor="handoff-draft-reply"
					>
						Draft reply
					</label>
					<Textarea
						className="border-hairline bg-surface-1"
						id="handoff-draft-reply"
						onChange={(event) => {
							setDraft(event.target.value);
							dirtyRef.current = true;
						}}
						rows={6}
						value={draft}
					/>
					<div className="flex flex-wrap gap-2">
						<Button
							disabled={isSaving || isSending || isRegenerating}
							onClick={handleSave}
							size="sm"
							variant="outline"
						>
							Save draft
						</Button>
						<Button
							disabled={
								isSending ||
								isSaving ||
								isRegenerating ||
								status === "resolved" ||
								draft.trim().length === 0
							}
							onClick={handleSend}
							size="sm"
						>
							<SendIcon className="size-3.5" />
							{isSending ? "Sending..." : "Send draft"}
						</Button>
						<Button
							disabled={isRegenerating || isSending || isSaving}
							onClick={handleRegenerate}
							size="sm"
							variant="ghost"
						>
							<RefreshCwIcon className="size-3.5" />
							{isRegenerating ? "Regenerating..." : "Regenerate"}
						</Button>
					</div>
				</div>
			</CardContent>
		</Card>
	);
};
