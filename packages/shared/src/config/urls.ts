export const PUBLIC_APP_ORIGIN = "https://asklyxsen.vercel.app";

export const PUBLIC_WIDGET_ORIGIN = "https://askly-widget.vercel.app";

export const LOCAL_WIDGET_ORIGIN = "http://localhost:3001";

export const WIDGET_SCRIPT_PATH = "/widget.js";

export const widgetScriptSrc = (origin: string): string =>
	`${origin.replace(/\/+$/, "")}${WIDGET_SCRIPT_PATH}`;
