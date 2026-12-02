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

	// biome-ignore lint/correctness/useExhaustiveDependencies: apply packet draft only when not dirty
	useEffect(() => {
		if (packet && !dirtyRef.current) {
			setDraft(packet.draftReply);
		}
	}, [packet?._id, packet?.updatedAt]);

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
		<Card className="mx-2 my-2 border-dashed">
			<CardHeader className="gap-2">
				<div className="flex flex-wrap items-center gap-2">
					<CardTitle className="text-sm">Warm handoff packet</CardTitle>
					<Badge variant="outline">Transcript carried over</Badge>
					<Badge variant="secondary">{packet.intentLabel}</Badge>
				</div>
				<CardDescription className="text-xs">
					Full visitor transcript and context are included for the operator.
					Edit the draft reply before sending.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-3">
				{packet.citations.length > 0 && (
					<div className="space-y-1">
						<p className="text-xs font-medium text-muted-foreground">
							Cited sources
						</p>
						<ul className="space-y-1 text-xs">
							{packet.citations.map((citation) => (
								<li
									className="rounded-md border bg-muted/40 p-2"
									key={citation.id}
								>
									<div className="font-medium">
										{citation.title}
										{citation.page ? ` (p. ${citation.page})` : ""}
									</div>
									<div className="text-muted-foreground">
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
						<pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-md border bg-muted/40 p-2 text-xs">
							{packet.transcript}
						</pre>
					</CollapsibleContent>
				</Collapsible>

				<div className="space-y-2">
					<label
						className="text-xs font-medium text-muted-foreground"
						htmlFor="handoff-draft-reply"
					>
						Draft reply
					</label>
					<Textarea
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
