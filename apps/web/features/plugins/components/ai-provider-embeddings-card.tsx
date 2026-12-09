"use client";

import {
	Badge,
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Input,
	Label,
} from "@workspace/ui";
import { TriangleAlert } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";

type ProviderDefinition = {
	keyLabel: string;
	keyPlaceholder: string;
	name: string;
};

type EmbeddingsCardProps = {
	definition: ProviderDefinition;
	embeddingModel: string;
	embeddingDimension: number;
	embeddingDefinition: ProviderDefinition;
	usesSeparateEmbeddingKey: boolean;
	hasStoredEmbeddingKey: boolean | undefined;
	embeddingApiKey: string;
	embeddingChanges: boolean;
	setEmbeddingApiKey: Dispatch<SetStateAction<string>>;
};

export const AiProviderEmbeddingsCard = ({
	definition,
	embeddingModel,
	embeddingDimension,
	embeddingDefinition,
	usesSeparateEmbeddingKey,
	hasStoredEmbeddingKey,
	embeddingApiKey,
	embeddingChanges,
	setEmbeddingApiKey,
}: EmbeddingsCardProps) => (
	<Card>
		<CardHeader>
			<CardTitle>Knowledge base embeddings</CardTitle>
			<CardDescription>
				Semantic search always uses a dedicated embedding model.
			</CardDescription>
		</CardHeader>
		<CardContent className="space-y-5">
			<div className="grid gap-4 rounded-lg border border-hairline bg-surface-2 p-4 sm:grid-cols-3">
				<div className="space-y-1">
					<p className="text-xs text-ink-subtle">Provider</p>
					<p className="text-sm font-medium">{embeddingDefinition.name}</p>
				</div>
				<div className="space-y-1">
					<p className="text-xs text-ink-subtle">Model</p>
					<p className="text-sm font-medium">{embeddingModel}</p>
				</div>
				<div className="space-y-1">
					<p className="text-xs text-ink-subtle">Dimensions</p>
					<p className="text-sm font-medium tabular-nums">
						{embeddingDimension}
					</p>
				</div>
			</div>

			{usesSeparateEmbeddingKey ? (
				<div className="space-y-2">
					<div className="flex items-center justify-between gap-2">
						<Label htmlFor="ai-embedding-key">
							{embeddingDefinition.keyLabel} for embeddings
						</Label>
						<Badge
							className={
								hasStoredEmbeddingKey
									? "border-hairline bg-surface-2 text-success"
									: "border-hairline bg-surface-2 text-ink-subtle"
							}
							variant="outline"
						>
							{hasStoredEmbeddingKey ? "Stored" : "Not configured"}
						</Badge>
					</div>
					<Input
						autoComplete="off"
						className="h-11 bg-surface-2"
						id="ai-embedding-key"
						onChange={(event) => setEmbeddingApiKey(event.target.value)}
						placeholder={
							hasStoredEmbeddingKey
								? "Enter a new key to replace the stored one"
								: embeddingDefinition.keyPlaceholder
						}
						type="password"
						value={embeddingApiKey}
					/>
					<p className="text-xs text-ink-subtle">
						{definition.name} does not provide embeddings, so search keeps using{" "}
						{embeddingDefinition.name}.
					</p>
				</div>
			) : null}

			{embeddingChanges ? (
				<div className="flex items-start gap-3 rounded-lg border border-hairline bg-surface-2 p-4 text-sm text-ink-muted">
					<TriangleAlert
						className="mt-0.5 size-4 shrink-0 text-warning"
						aria-hidden="true"
					/>
					<p>
						Switching to {embeddingDefinition.name} changes how vectors are
						created. You will be asked to confirm before saving, and the
						knowledge base must be re-embedded afterwards.
					</p>
				</div>
			) : null}
		</CardContent>
	</Card>
);
