"use client";

import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@workspace/ui";
import { Loader2, TriangleAlert } from "lucide-react";

interface AiProviderReembedDialogProps {
	currentEmbeddingLabel: string;
	isSaving: boolean;
	nextEmbeddingLabel: string;
	onConfirm: () => void;
	onOpenChange: (open: boolean) => void;
	open: boolean;
}

export const AiProviderReembedDialog = ({
	currentEmbeddingLabel,
	isSaving,
	nextEmbeddingLabel,
	onConfirm,
	onOpenChange,
	open,
}: AiProviderReembedDialogProps) => {
	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<TriangleAlert className="size-4 text-warning" aria-hidden="true" />
						Re-embed your knowledge base?
					</DialogTitle>
					<DialogDescription>
						Switching embeddings changes how vectors are produced. Existing
						vectors were created with {currentEmbeddingLabel} and cannot be
						searched with {nextEmbeddingLabel}, so those files stay unavailable
						until they are re-embedded.
					</DialogDescription>
				</DialogHeader>
				<div className="rounded-lg border border-hairline bg-surface-2 p-4 text-sm leading-relaxed text-ink-muted">
					The new provider is saved first. Re-upload or re-embed your files
					afterwards, then clear the warning on the AI Provider page.
				</div>
				<DialogFooter>
					<Button
						disabled={isSaving}
						onClick={() => onOpenChange(false)}
						variant="outline"
					>
						Cancel
					</Button>
					<Button disabled={isSaving} onClick={onConfirm}>
						{isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
						Save and continue
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};
