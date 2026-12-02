"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { Button, Label, Textarea } from "@workspace/ui";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const OperatorCorrectionForm = ({
	conversationId,
	messageId,
	text,
}: {
	conversationId: Id<"conversations">;
	messageId: string;
	text: string;
}) => {
	const correctMessage = useMutation(api.private.messages.correctMessage);
	const [draft, setDraft] = useState(text);
	const [baseText, setBaseText] = useState(text);
	const [reviewedBase, setReviewedBase] = useState(text);
	const [isSaving, setIsSaving] = useState(false);
	const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

	const trimmedDraft = draft.trim();
	const isEmpty = trimmedDraft.length === 0;
	const isNoOp = trimmedDraft === text.trim();
	const baseChanged = text.trim() !== reviewedBase.trim();
	const canSave = !isEmpty && !isNoOp && !isSaving && !baseChanged;

	useEffect(() => {
		if (text === baseText) return;
		const wasPristine = draft.trim() === baseText.trim();
		if (wasPristine) {
			setDraft(text);
			setReviewedBase(text);
		}
		setBaseText(text);
	}, [text, baseText, draft]);

	const handleSave = async () => {
		if (!canSave) return;
		setIsSaving(true);
		setStatus("idle");
		try {
			await correctMessage({
				conversationId,
				messageId,
				correctedText: trimmedDraft,
			});
			setStatus("success");
			setDraft(trimmedDraft);
			toast.success("Answer corrected");
		} catch (error) {
			setStatus("error");
			toast.error(
				error instanceof Error ? error.message : "Could not save correction",
			);
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<section className="flex flex-col gap-2">
			<Label htmlFor={`correction-${messageId}`}>Correct this answer</Label>
			<Textarea
				aria-label="Corrected answer text"
				disabled={isSaving}
				id={`correction-${messageId}`}
				onChange={(event) => {
					setDraft(event.target.value);
					setStatus("idle");
				}}
				value={draft}
			/>
			{isEmpty && (
				<p className="text-xs text-muted-foreground">
					Correction cannot be empty.
				</p>
			)}
			{!isEmpty && isNoOp && (
				<p className="text-xs text-muted-foreground">
					Correction must change the answer.
				</p>
			)}
			{baseChanged && (
				<div className="flex flex-col gap-1">
					<p className="text-xs text-muted-foreground">
						Answer changed while editing; review the changed base before saving.
					</p>
					<Button
						onClick={() => setReviewedBase(text)}
						type="button"
						variant="outline"
					>
						Review changed answer
					</Button>
				</div>
			)}
			{status === "success" && (
				<output className="text-xs text-green-600">Correction saved.</output>
			)}
			{status === "error" && (
				<p className="text-xs text-destructive" role="alert">
					Could not save correction.
				</p>
			)}
			<Button disabled={!canSave} onClick={handleSave} type="button">
				{isSaving ? "Saving…" : "Save correction"}
			</Button>
		</section>
	);
};
