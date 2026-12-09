"use client";

import { api } from "@workspace/backend/api";
import type { EmbeddingConfig } from "@workspace/backend/types";
import { Button, Spinner } from "@workspace/ui";
import { useMutation } from "convex/react";
import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "../lib/convex-error";

interface AiProviderReembedBannerProps {
	embedding: EmbeddingConfig;
}

export const AiProviderReembedBanner = ({
	embedding,
}: AiProviderReembedBannerProps) => {
	const confirmReembed = useMutation(api.private.aiSettings.confirmReembed);
	const [isConfirming, setIsConfirming] = useState(false);

	const onConfirm = async () => {
		try {
			setIsConfirming(true);
			await confirmReembed({
				embeddingProvider: embedding.provider,
				embeddingModel: embedding.model,
				embeddingDimension: embedding.dimension,
			});
			toast.success("Re-embedding started");
		} catch (error) {
			toast.error(getErrorMessage(error, "Something went wrong"));
		} finally {
			setIsConfirming(false);
		}
	};

	return (
		<div
			className="flex items-start gap-3 rounded-lg border border-hairline bg-surface-2 p-4"
			role="alert"
		>
			<TriangleAlert
				className="mt-0.5 size-4 shrink-0 text-warning"
				aria-hidden="true"
			/>
			<div className="space-y-1.5">
				<p className="text-sm font-medium text-foreground">
					Knowledge base re-embedding required
				</p>
				<p className="text-sm leading-relaxed text-ink-muted">
					The embedding model changed. New uploads use the new model, but older
					files are not searchable until they are re-embedded. Start the
					migration to re-index them in the background.
				</p>
				<Button
					className="mt-1"
					disabled={isConfirming}
					onClick={onConfirm}
					size="sm"
					variant="outline"
				>
					{isConfirming ? <Spinner /> : null}
					Start re-embedding
				</Button>
			</div>
		</div>
	);
};
