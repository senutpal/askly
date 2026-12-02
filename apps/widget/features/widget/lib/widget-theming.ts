import type { Doc } from "@workspace/backend/types";
import type { WidgetPosition } from "@workspace/shared/post-message";
import type { CSSProperties } from "react";

export type WidgetTheming = NonNullable<Doc<"widgetSettings">["theming"]>;

export const DEFAULT_WIDGET_POSITION: WidgetPosition = "bottom-right";

export const DEFAULT_WIDGET_BRANDING_NAME = "Askly";

export const widgetThemingPosition = (
	theming: WidgetTheming | undefined,
): WidgetPosition => theming?.position ?? DEFAULT_WIDGET_POSITION;

export const widgetThemingBrandingName = (
	theming: WidgetTheming | undefined,
): string => {
	const name = theming?.branding?.name?.trim();
	return name ? name : DEFAULT_WIDGET_BRANDING_NAME;
};

export const widgetThemingLogo = (
	theming: WidgetTheming | undefined,
): string | null => {
	const logo = theming?.logo?.trim();
	return logo ? logo : null;
};

export const widgetThemingStyles = (
	theming: WidgetTheming | undefined,
): CSSProperties => {
	const colors = theming?.colors;
	const styles: Record<string, string> = {};

	if (theming?.font?.trim()) {
		styles.fontFamily = theming.font;
		styles["--widget-font"] = theming.font;
	}
	if (colors?.primary) {
		styles["--widget-primary"] = colors.primary;
		styles["--color-primary"] = colors.primary;
		styles["--color-ring"] = colors.primary;
	}
	if (colors?.background) {
		styles["--widget-background"] = colors.background;
		styles.backgroundColor = colors.background;
		styles["--color-background"] = colors.background;
	}
	if (colors?.text) {
		styles["--widget-text"] = colors.text;
		styles.color = colors.text;
		styles["--color-foreground"] = colors.text;
	}
	if (colors?.surface) {
		styles["--widget-surface"] = colors.surface;
		styles["--color-secondary"] = colors.surface;
		styles["--color-muted"] = colors.surface;
		styles["--color-accent"] = colors.surface;
	}

	return styles as CSSProperties;
};
