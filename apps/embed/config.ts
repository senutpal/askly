import { LOCAL_WIDGET_ORIGIN } from "@workspace/shared/config/urls";

export const EMBED_CONFIG = {
	WIDGET_URL: import.meta.env.VITE_WIDGET_URL || LOCAL_WIDGET_ORIGIN,
	DEFAULT_POSITION: "bottom-right" as const,
};
