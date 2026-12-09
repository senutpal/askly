"use client";

import { Button } from "@workspace/ui";
import { useAtomValue, useSetAtom } from "jotai";
import { X } from "lucide-react";
import { proactivePromptAtom } from "../atoms/widget-atoms";

export const WidgetProactivePrompt = () => {
	const prompt = useAtomValue(proactivePromptAtom);
	const setPrompt = useSetAtom(proactivePromptAtom);

	if (!prompt) return null;

	return (
		<output className="mx-3 mt-3 flex items-start gap-2 rounded-2xl border border-hairline bg-surface-2 p-3 text-sm text-foreground">
			<p className="flex-1 font-medium">{prompt.message}</p>
			<Button
				type="button"
				variant="ghost"
				size="icon"
				aria-label="Dismiss proactive message"
				onClick={() => setPrompt(null)}
				className="size-10 shrink-0 rounded-lg text-ink-subtle hover:bg-surface-3 hover:text-foreground"
			>
				<X className="size-4" />
			</Button>
		</output>
	);
};
