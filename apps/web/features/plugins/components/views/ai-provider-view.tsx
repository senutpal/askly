"use client";

import { api } from "@workspace/backend/api";
import { Separator, Skeleton } from "@workspace/ui";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { AiGroundingCard } from "../ai-grounding-card";
import { AiProviderForm } from "../ai-provider-form";
import { AiProviderReembedBanner } from "../ai-provider-reembed-banner";

export const AiProviderView = () => {
	const settings = useQuery(api.private.aiSettings.get);

	return (
		<div className="min-h-screen w-full bg-canvas p-6 md:p-12">
			<div className="mx-auto w-full max-w-4xl space-y-8">
				<header className="space-y-2">
					<h1 className="font-semibold text-3xl tracking-tight md:text-4xl">
						AI Provider
					</h1>
					<p className="max-w-2xl text-base text-ink-subtle">
						Pick the model that answers customers, enhances replies, and powers
						knowledge base search.
					</p>
				</header>

				<Separator className="bg-hairline" />

				{settings === undefined ? (
					<Skeleton className="h-[32rem] w-full rounded-lg" />
				) : (
					<div className="space-y-6">
						{settings.reembedRequired ? (
							<AiProviderReembedBanner
								embedding={{
									provider: settings.embeddingProvider,
									model: settings.embeddingModel,
									dimension: settings.embeddingDimension,
								}}
							/>
						) : null}
						<AiProviderForm settings={settings} />
						<AiGroundingCard />
					</div>
				)}
			</div>
		</div>
	);
};
