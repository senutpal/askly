import type { WidgetPosition } from "@workspace/shared/post-message";

export const WIDGET_GLOBAL = "AsklyWidget" as const;
export const INSTANCE_MARKER = "__asklyWidgetInstance" as const;
export const BUTTON_ID = "askly-widget-button" as const;
export const CONTAINER_ID = "askly-widget-container" as const;
export const ORGANIZATION_ID_ATTRIBUTE = "data-organization-id" as const;
export const POSITION_ATTRIBUTE = "data-position" as const;

export type AsklyWidgetInitConfig = {
	organizationId?: string;
	position?: WidgetPosition;
};

export type AsklyWidgetApi = {
	init: (config: AsklyWidgetInitConfig) => void;
	show: () => void;
	hide: () => void;
	destroy: () => void;
};

export type AsklyWindow = typeof window & {
	AsklyWidget?: AsklyWidgetApi;
	__asklyWidgetInstance?: boolean;
};

export const asklyWindow = (): AsklyWindow => window as AsklyWindow;

export const findEmbedScript = (): HTMLScriptElement | null => {
	const current = document.currentScript as HTMLScriptElement | null;
	if (current?.getAttribute(ORGANIZATION_ID_ATTRIBUTE)) {
		return current;
	}
	const candidates = Array.from(
		document.querySelectorAll<HTMLScriptElement>(
			`script[${ORGANIZATION_ID_ATTRIBUTE}]`,
		),
	);
	const matching = candidates.filter((script) => {
		try {
			return /\/(?:widget(?:\.iife)?|embed)\.js$/.test(
				new URL(script.src).pathname,
			);
		} catch {
			return false;
		}
	});
	if (matching.length === 1) return matching[0] ?? null;
	if (matching.length === 0 && candidates.length === 1)
		return candidates[0] ?? null;
	if (candidates.length > 1)
		console.error("Askly Widget: ambiguous embed script");
	return null;
};
