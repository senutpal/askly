"use client";

import { useAtomValue } from "jotai";
import { widgetSettingsAtom } from "../atoms/widget-atoms";
import {
	DEFAULT_WIDGET_BRANDING_NAME,
	widgetThemingBrandingName,
} from "../lib/widget-theming";

export const WidgetBranding = () => {
	const widgetSettings = useAtomValue(widgetSettingsAtom);
	const theming = widgetSettings?.theming;
	const branding = theming?.branding;

	if (branding?.showPoweredBy === false) {
		return null;
	}

	const name = widgetThemingBrandingName(theming);
	const label = `Powered by ${name || DEFAULT_WIDGET_BRANDING_NAME}`;
	const url = branding?.url?.trim();

	return (
		<div className="flex min-h-10 shrink-0 items-center justify-center border-t border-hairline bg-surface-1/80 px-3 text-center text-xs font-medium text-ink-subtle backdrop-blur-xl">
			{url ? (
				<a
					href={url}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex min-h-10 items-center justify-center px-2 text-ink-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1"
				>
					{label}
				</a>
			) : (
				label
			)}
		</div>
	);
};
