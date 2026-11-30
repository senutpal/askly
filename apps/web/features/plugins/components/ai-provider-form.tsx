"use client";

import {
	AI_PROVIDERS,
	getProviderDefinition,
} from "@workspace/backend/aiProviders";
import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@workspace/ui";
import { CheckCircle2, Loader2, PlugZap, XCircle } from "lucide-react";

import { AiProviderCard } from "./ai-provider-card";
import { AiProviderCredentialsCard } from "./ai-provider-credentials-card";
import { AiProviderEmbeddingsCard } from "./ai-provider-embeddings-card";
import { AiProviderReembedDialog } from "./ai-provider-reembed-dialog";
import { type AiSettingsView, useAiProviderForm } from "./use-ai-provider-form";

interface AiProviderFormProps {
	settings: AiSettingsView;
}

export const AiProviderForm = ({ settings }: AiProviderFormProps) => {
	const {
		provider,
		definitionView,
		embeddingDefinitionView,
		model,
		baseUrl,
		apiKey,
		embeddingApiKey,
		isSaving,
		isTesting,
		testResult,
		isReembedOpen,
		hasStoredKey,
		embeddingModel,
		embeddingDimension,
		usesSeparateEmbeddingKey,
		hasStoredEmbeddingKey,
		embeddingChanges,
		modelOptions,
		selectedModel,
		setModel,
		setApiKey,
		setBaseUrl,
		setEmbeddingApiKey,
		setIsReembedOpen,
		resetTestResult,
		selectProvider,
		onSubmit,
		onTest,
		persist,
	} = useAiProviderForm(settings);

	return (
		<form className="space-y-6" onSubmit={onSubmit}>
			<Card className="border-border/60">
				<CardHeader>
					<CardTitle>Provider</CardTitle>
					<CardDescription>
						Choose which provider answers your customers and enhances replies.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					<div className="grid gap-3 md:grid-cols-3">
						{AI_PROVIDERS.map((item) => (
							<AiProviderCard
								definition={item}
								isSelected={item.id === provider}
								key={item.id}
								onSelect={() => selectProvider(item.id)}
							/>
						))}
					</div>

					<div className="space-y-2">
						<Label htmlFor="ai-model">Model</Label>
						<Select
							onValueChange={(value) => {
								setModel(value);
								resetTestResult();
							}}
							value={model}
						>
							<SelectTrigger className="h-11 w-full rounded-xl" id="ai-model">
								<SelectValue placeholder="Choose a model" />
							</SelectTrigger>
							<SelectContent>
								{modelOptions.map((option) => (
									<SelectItem key={option.id} value={option.id}>
										{option.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						{selectedModel ? (
							<p className="text-muted-foreground text-xs">
								{selectedModel.description}
							</p>
						) : null}
					</div>
				</CardContent>
			</Card>

			<AiProviderCredentialsCard
				apiKey={apiKey}
				baseUrl={baseUrl}
				definition={definitionView}
				hasStoredKey={hasStoredKey}
				resetTestResult={resetTestResult}
				setApiKey={setApiKey}
				setBaseUrl={setBaseUrl}
			/>

			<AiProviderEmbeddingsCard
				definition={definitionView}
				embeddingDimension={embeddingDimension}
				embeddingModel={embeddingModel}
				embeddingApiKey={embeddingApiKey}
				embeddingChanges={embeddingChanges}
				embeddingDefinition={embeddingDefinitionView}
				hasStoredEmbeddingKey={hasStoredEmbeddingKey}
				setEmbeddingApiKey={setEmbeddingApiKey}
				usesSeparateEmbeddingKey={usesSeparateEmbeddingKey}
			/>

			{testResult ? (
				<Alert
					className={
						testResult.ok
							? "border-emerald-500/40 bg-emerald-50/60 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100"
							: undefined
					}
					variant={testResult.ok ? "default" : "destructive"}
				>
					{testResult.ok ? <CheckCircle2 /> : <XCircle />}
					<AlertTitle>
						{testResult.ok ? "Connection works" : "Connection failed"}
					</AlertTitle>
					<AlertDescription
						className={
							testResult.ok
								? "text-emerald-800 dark:text-emerald-200"
								: undefined
						}
					>
						{testResult.message}
					</AlertDescription>
				</Alert>
			) : null}

			<div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
				<Button
					className="rounded-xl"
					disabled={isSaving || isTesting}
					onClick={onTest}
					type="button"
					variant="outline"
				>
					{isTesting ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<PlugZap className="size-4" />
					)}
					Test connection
				</Button>
				<Button
					className="rounded-xl"
					disabled={isSaving || isTesting}
					type="submit"
				>
					{isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
					Save changes
				</Button>
			</div>

			<AiProviderReembedDialog
				currentEmbeddingLabel={`${getProviderDefinition(settings.embeddingProvider).name} (${settings.embeddingModel})`}
				isSaving={isSaving}
				nextEmbeddingLabel={`${embeddingDefinitionView.name} (${embeddingModel})`}
				onConfirm={() => void persist(true)}
				onOpenChange={setIsReembedOpen}
				open={isReembedOpen}
			/>
		</form>
	);
};
