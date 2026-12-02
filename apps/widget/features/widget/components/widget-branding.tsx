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
		<div className="shrink-0 border-t border-black/5 bg-white/80 px-3 py-1.5 text-center text-[10px] font-medium text-gray-400 backdrop-blur-xl">
			{url ? (
				<a
					href={url}
					target="_blank"
					rel="noopener noreferrer"
					className="hover:text-gray-600"
				>
					{label}
				</a>
			) : (
				label
			)}
		</div>
	);
};
