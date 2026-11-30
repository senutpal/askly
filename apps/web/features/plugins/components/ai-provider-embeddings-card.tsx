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
	<Card className="border-border/60">
		<CardHeader>
			<CardTitle>Knowledge base embeddings</CardTitle>
			<CardDescription>
				Semantic search always uses a dedicated embedding model.
			</CardDescription>
		</CardHeader>
		<CardContent className="space-y-5">
			<div className="grid gap-4 rounded-2xl border border-border/60 bg-muted/20 p-4 sm:grid-cols-3">
				<div className="space-y-1">
					<p className="text-muted-foreground text-xs">Provider</p>
					<p className="font-medium text-sm">{embeddingDefinition.name}</p>
				</div>
				<div className="space-y-1">
					<p className="text-muted-foreground text-xs">Model</p>
					<p className="font-medium text-sm">{embeddingModel}</p>
				</div>
				<div className="space-y-1">
					<p className="text-muted-foreground text-xs">Dimensions</p>
					<p className="font-medium text-sm">{embeddingDimension}</p>
				</div>
			</div>

			{usesSeparateEmbeddingKey ? (
				<div className="space-y-2">
					<div className="flex items-center justify-between gap-2">
						<Label htmlFor="ai-embedding-key">
							{embeddingDefinition.keyLabel} for embeddings
						</Label>
						<Badge variant={hasStoredEmbeddingKey ? "secondary" : "outline"}>
							{hasStoredEmbeddingKey ? "Stored" : "Not set"}
						</Badge>
					</div>
					<Input
						autoComplete="off"
						className="h-11 rounded-xl bg-muted/40"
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
					<p className="text-muted-foreground text-xs">
						{definition.name} does not provide embeddings, so search keeps using{" "}
						{embeddingDefinition.name}.
					</p>
				</div>
			) : null}

			{embeddingChanges ? (
				<div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-50/60 p-4 text-amber-900 text-sm dark:bg-amber-950/30 dark:text-amber-100">
					<TriangleAlert className="mt-0.5 size-4 shrink-0" />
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
