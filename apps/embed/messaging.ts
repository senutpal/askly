import {
	type AsklyMessageType,
	type AsklyPageContext,
	createAsklyMessage,
} from "@workspace/shared/post-message";
import { EMBED_CONFIG } from "./config";
import { currentPageContext } from "./page-context";

export const widgetOrigin = (): string =>
	new URL(EMBED_CONFIG.WIDGET_URL).origin;

export const buildWidgetUrl = (organizationId: string | null): string => {
	if (!organizationId) {
		throw new Error("Askly Widget: organization id is required");
	}
	const params = new URLSearchParams();
	params.append("organizationId", organizationId);
	params.append("hostOrigin", window.location.origin);
	return `${EMBED_CONFIG.WIDGET_URL}?${params.toString()}`;
};

export const notifyWidget = (
	iframe: HTMLIFrameElement | null,
	iframeLoaded: boolean,
	type: AsklyMessageType,
	page?: AsklyPageContext,
): void => {
	if (!iframeLoaded || !iframe?.contentWindow) {
		return;
	}
	try {
		const message = createAsklyMessage(
			type,
			undefined,
			undefined,
			page?.pageUrl,
			page?.pageTitle,
		);
		iframe.contentWindow.postMessage(message, widgetOrigin());
	} catch {
		return;
	}
};

export const notifyPage = (
	iframe: HTMLIFrameElement | null,
	iframeLoaded: boolean,
): void => {
	notifyWidget(iframe, iframeLoaded, "askly:page", currentPageContext());
};
