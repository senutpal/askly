"use client";

import {
	getEmbeddingConfig,
	getProviderDefinition,
	requiresReembed,
} from "@workspace/backend/aiProviders";
import { api } from "@workspace/backend/api";
import type { AiProvider } from "@workspace/backend/types";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { type FormEvent, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { getConvexErrorData, getErrorMessage } from "../lib/convex-error";

export type AiSettingsView = FunctionReturnType<
	typeof api.private.aiSettings.get
>;

export type TestResult = {
	ok: boolean;
	message: string;
};

export function useAiProviderForm(settings: AiSettingsView) {
	const saveSettings = useAction(api.private.aiSettings.save);
	const testConnection = useAction(api.private.aiSettings.testConnection);

	const [provider, setProvider] = useState<AiProvider>(settings.provider);
	const [model, setModel] = useState(settings.model);
	const [baseUrl, setBaseUrl] = useState(settings.baseUrl ?? "");
	const [apiKey, setApiKey] = useState("");
	const [embeddingApiKey, setEmbeddingApiKey] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [isTesting, setIsTesting] = useState(false);
	const [testResult, setTestResult] = useState<TestResult | null>(null);
	const [isReembedOpen, setIsReembedOpen] = useState(false);
	const testRequestId = useRef(0);

	const resetTestResult = () => {
		testRequestId.current += 1;
		setTestResult(null);
	};

	const definition = getProviderDefinition(provider);
	const hasStoredKey = settings.keys[provider];

	const embedding = getEmbeddingConfig(provider);
	const embeddingDefinition = getProviderDefinition(embedding.provider);
	const usesSeparateEmbeddingKey = embedding.provider !== provider;
	const hasStoredEmbeddingKey = settings.keys[embedding.provider];
	const isEmbeddingKeyMissing =
		usesSeparateEmbeddingKey &&
		!hasStoredEmbeddingKey &&
		!embeddingApiKey.trim();
	const embeddingChanges = requiresReembed(
		{
			provider: settings.embeddingProvider,
			model: settings.embeddingModel,
			dimension: settings.embeddingDimension,
		},
		embedding,
	);

	const modelOptions = useMemo(() => {
		const options = [...definition.models];

		if (model.trim() && !options.some((option) => option.id === model)) {
			options.unshift({
				id: model,
				label: model,
				description: "Currently selected model.",
			});
		}

		return options;
	}, [definition, model]);

	const selectedModel = modelOptions.find((option) => option.id === model);

	const selectProvider = (next: AiProvider) => {
		if (next === provider) {
			return;
		}

		setProvider(next);
		setModel(
			next === settings.provider
				? settings.model
				: getProviderDefinition(next).defaultModel,
		);
		setBaseUrl(next === settings.provider ? (settings.baseUrl ?? "") : "");
		setApiKey("");
		setEmbeddingApiKey("");
		resetTestResult();
	};

	const persist = async (acknowledgeReembed: boolean) => {
		const submittedApiKey = apiKey.trim();
		const submittedEmbeddingApiKey = embeddingApiKey.trim();

		setIsSaving(true);

		try {
			const result = await saveSettings({
				provider,
				model,
				apiKey: submittedApiKey || undefined,
				embeddingApiKey: usesSeparateEmbeddingKey
					? submittedEmbeddingApiKey || undefined
					: undefined,
				baseUrl: baseUrl.trim() || undefined,
				acknowledgeReembed: acknowledgeReembed || undefined,
			});

			setApiKey((current) =>
				current.trim() === submittedApiKey ? "" : current,
			);
			setEmbeddingApiKey((current) =>
				current.trim() === submittedEmbeddingApiKey ? "" : current,
			);
			resetTestResult();
			setIsReembedOpen(false);
			toast.success(
				result.reembedRequired
					? "AI provider saved. Re-embed your knowledge base to finish."
					: "AI provider saved",
			);
		} catch (error) {
			if (getConvexErrorData(error)?.code === "REEMBED_REQUIRED") {
				setIsReembedOpen(true);
			} else {
				toast.error(getErrorMessage(error, "Something went wrong"));
			}
		} finally {
			setIsSaving(false);
		}
	};

	const onSubmit = (event: FormEvent) => {
		event.preventDefault();

		if (!apiKey.trim() && !hasStoredKey) {
			toast.error(`Enter your ${definition.keyLabel}.`);
			return;
		}

		if (isEmbeddingKeyMissing) {
			toast.error(
				`Enter your ${embeddingDefinition.keyLabel} for knowledge base embeddings.`,
			);
			return;
		}

		if (embeddingChanges) {
			setIsReembedOpen(true);
			return;
		}

		void persist(false);
	};

	const onTest = async () => {
		const requestId = testRequestId.current + 1;
		testRequestId.current = requestId;

		setIsTesting(true);
		setTestResult(null);

		try {
			const result = await testConnection({
				provider,
				model,
				apiKey: apiKey.trim() || undefined,
				baseUrl: baseUrl.trim() || undefined,
			});

			if (testRequestId.current === requestId) {
				setTestResult(result);
			}
		} catch (error) {
			if (testRequestId.current === requestId) {
				setTestResult({
					ok: false,
					message: getErrorMessage(error, "Could not test the connection."),
				});
			}
		} finally {
			setIsTesting(false);
		}
	};

	return {
		provider,
		definitionView: {
			keyLabel: definition.keyLabel,
			keyPlaceholder: definition.keyPlaceholder,
			keyUrl: definition.keyUrl,
			name: definition.name,
		},
		embeddingDefinitionView: {
			keyLabel: embeddingDefinition.keyLabel,
			keyPlaceholder: embeddingDefinition.keyPlaceholder,
			name: embeddingDefinition.name,
		},
		model,
		baseUrl,
		apiKey,
		embeddingApiKey,
		isSaving,
		isTesting,
		testResult,
		isReembedOpen,
		hasStoredKey,
		embeddingModel: embedding.model,
		embeddingDimension: embedding.dimension,
		usesSeparateEmbeddingKey,
		hasStoredEmbeddingKey,
		embeddingChanges,
		modelOptions: modelOptions.map((option) => ({
			id: option.id,
			label: option.label,
			description: option.description,
		})),
		selectedModel: selectedModel
			? {
					id: selectedModel.id,
					label: selectedModel.label,
					description: selectedModel.description,
				}
			: undefined,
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
	};
}
