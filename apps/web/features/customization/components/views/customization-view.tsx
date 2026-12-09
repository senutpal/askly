"use client";

import { api } from "@workspace/backend/api";
import { Separator } from "@workspace/ui";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { Loader2Icon } from "lucide-react";

import { CustomizationForm } from "../customization-form";

export const CustomizationView = () => {
	const widgetSettings = useQuery(api.private.widgetSettings.getOne);
	const vapiPlugin = useQuery(api.private.plugins.getOne, { service: "vapi" });

	const isLoading = widgetSettings === undefined || vapiPlugin === undefined;

	if (isLoading) {
		return (
			<div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-canvas p-8">
				<Loader2Icon className="size-5 animate-spin text-ink-subtle" />
				<p className="text-sm text-ink-subtle">Loading settings...</p>
			</div>
		);
	}
	return (
		<div className="min-h-svh w-full bg-canvas p-6 md:p-10">
			<div className="mx-auto w-full max-w-6xl space-y-8">
				<div className="max-w-2xl space-y-2">
					<h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
						Make it <span className="text-link-accent">yours</span>
					</h1>
					<p className="text-sm leading-relaxed text-ink-subtle md:text-base">
						Customize how your chat widget looks and behaves to match your
						brand.
					</p>
				</div>

				<Separator className="bg-hairline" />

				<CustomizationForm
					initialData={widgetSettings}
					hasVapiPlugin={!!vapiPlugin}
				/>
			</div>
		</div>
	);
};
