import type { WidgetThemingForm } from "../schema";

const clean = (value: string | undefined): string | undefined => {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
};

export type ThemingPayload = {
	colors: {
		primary?: string;
		background?: string;
		text?: string;
		surface?: string;
	};
	logo?: string;
	font?: string;
	position: "bottom-right" | "bottom-left";
	branding: {
		name?: string;
		url?: string;
		showPoweredBy: boolean;
	};
};

export const buildThemingPayload = (
	theming: WidgetThemingForm,
): ThemingPayload => ({
	colors: {
		primary: clean(theming.colors.primary),
		background: clean(theming.colors.background),
		text: clean(theming.colors.text),
		surface: clean(theming.colors.surface),
	},
	logo: clean(theming.logo),
	font: clean(theming.font),
	position: theming.position,
	branding: {
		name: clean(theming.branding.name),
		url: clean(theming.branding.url),
		showPoweredBy: theming.branding.showPoweredBy,
	},
});
