import {
	type AsklyMessageType,
	isAsklyMessage,
	isWidgetPosition,
	type WidgetPosition,
} from "@workspace/shared/post-message";
import { EMBED_CONFIG } from "./config";
import { chatBubbleIcon, closeIcon } from "./icons";
import {
	type AsklyWidgetApi,
	type AsklyWidgetInitConfig,
	asklyWindow,
	BUTTON_ID,
	CONTAINER_ID,
	findEmbedScript,
	INSTANCE_MARKER,
	ORGANIZATION_ID_ATTRIBUTE,
	POSITION_ATTRIBUTE,
	WIDGET_GLOBAL,
} from "./instance";
import {
	buildWidgetUrl,
	notifyPage as notifyPageImpl,
	notifyWidget as notifyWidgetImpl,
	widgetOrigin,
} from "./messaging";
import { applyPosition, buttonStyles, containerStyles } from "./position";
import { createSpaNavigationHook } from "./spa-navigation";

const MOTION = "220ms cubic-bezier(0.23, 1, 0.32, 1)";
const SURFACE = "#0f1011";
const HAIRLINE = "#23252a";
const INK = "#f7f8f8";
const ACCENT = "#5e6ad2";
const widgetCss = `
#askly-widget-button { transition: transform ${MOTION}, box-shadow ${MOTION}, filter ${MOTION} !important; }
#askly-widget-button:hover { transform: translateY(-1px); filter: brightness(1.12); }
#askly-widget-button:active { transform: scale(0.96); }
#askly-widget-button:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 3px; }
#askly-widget-container { transition: opacity ${MOTION}, transform ${MOTION} !important; }
@media (prefers-reduced-motion: reduce) {
	#askly-widget-button, #askly-widget-container { transition: none !important; }
}`;

(() => {
	const win = asklyWindow();
	if (win[INSTANCE_MARKER]) {
		return;
	}

	let iframe: HTMLIFrameElement | null = null;
	let container: HTMLDivElement | null = null;
	let button: HTMLButtonElement | null = null;
	let styleElement: HTMLStyleElement | null = null;
	let isOpen = false;
	let iframeLoaded = false;
	let rendered = false;
	let visibilityTimer: ReturnType<typeof setTimeout> | null = null;
	let organizationId: string | null = null;
	let position: WidgetPosition = EMBED_CONFIG.DEFAULT_POSITION;
	let hasExplicitPosition = false;
	let domReadyListener: (() => void) | null = null;
	let restoreSpaNavigation: (() => void) | null = null;

	const embedScript = findEmbedScript();
	if (embedScript) {
		organizationId = embedScript.getAttribute(ORGANIZATION_ID_ATTRIBUTE);
		const attrPosition = embedScript.getAttribute(POSITION_ATTRIBUTE);
		if (isWidgetPosition(attrPosition)) {
			position = attrPosition;
			hasExplicitPosition = true;
		}
	}

	if (!organizationId) {
		console.error("Askly Widget: data-organization-id attribute is required");
		return;
	}

	function notifyWidget(type: AsklyMessageType) {
		notifyWidgetImpl(iframe, iframeLoaded, type);
	}

	function notifyPage() {
		notifyPageImpl(iframe, iframeLoaded);
	}

	function init() {
		if (document.readyState !== "loading") return render();
		domReadyListener = render;
		document.addEventListener("DOMContentLoaded", render, { once: true });
	}

	function render() {
		if (rendered) return;
		rendered = true;

		styleElement = document.createElement("style");
		styleElement.textContent = widgetCss;
		document.head.appendChild(styleElement);

		button = document.createElement("button");
		button.id = BUTTON_ID;
		button.type = "button";
		button.setAttribute("aria-label", "Open Askly support chat");
		button.setAttribute("aria-expanded", "false");
		button.setAttribute("aria-controls", CONTAINER_ID);
		button.innerHTML = chatBubbleIcon;
		button.style.cssText = buttonStyles(position);
		button.style.borderRadius = "18px";
		button.style.background =
			"linear-gradient(180deg, #1a1b1e 0%, #0f1011 100%)";
		button.style.color = INK;
		button.style.border = `1px solid ${HAIRLINE}`;
		button.style.boxShadow = `inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 12px 32px -8px rgba(0, 0, 0, 0.65)`;
		button.addEventListener("click", toggleWidget);

		container = document.createElement("div");
		container.id = CONTAINER_ID;
		container.style.cssText = containerStyles(position);
		container.style.background = SURFACE;
		container.style.border = `1px solid ${HAIRLINE}`;
		container.style.borderRadius = "20px";
		container.style.boxShadow = `inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 32px 80px -24px rgba(0, 0, 0, 0.8)`;

		iframe = document.createElement("iframe");
		iframe.title = "Askly support chat";
		iframe.loading = "eager";
		iframe.setAttribute(
			"sandbox",
			"allow-scripts allow-forms allow-same-origin allow-popups",
		);
		iframe.style.cssText =
			"width: 100%; height: 100%; border: none; background: transparent;";
		iframe.allow = "microphone; clipboard-read; clipboard-write";
		iframe.addEventListener("load", handleIframeLoad);

		container.appendChild(iframe);
		document.body.appendChild(button);
		document.body.appendChild(container);
		applyPosition([button, container], position);

		window.addEventListener("message", handleMessage);
		window.addEventListener("popstate", notifyPage);
		window.addEventListener("hashchange", notifyPage);
		restoreSpaNavigation = createSpaNavigationHook(notifyPage);

		iframe.src = buildWidgetUrl(organizationId);
	}

	function handleIframeLoad() {
		iframeLoaded = true;
		applyPosition([button, container], position);
		notifyPage();
	}

	function handleMessage(event: MessageEvent) {
		let origin: string;
		try {
			origin = widgetOrigin();
		} catch (error) {
			console.error("Askly Widget: Invalid WIDGET_URL configuration", error);
			return;
		}

		const fromHost =
			event.origin === window.location.origin && event.source === window;
		const fromWidget =
			event.origin === origin &&
			iframe !== null &&
			event.source === iframe.contentWindow;
		if (!fromHost && !fromWidget) return;
		if (!isAsklyMessage(event.data)) return;

		switch (event.data.type) {
			case "askly:open":
				show();
				break;
			case "askly:close":
				hide();
				break;
			case "askly:toggle":
				toggleWidget();
				break;
			case "askly:position":
				if (!hasExplicitPosition && event.data.position) {
					position = event.data.position;
					applyPosition([button, container], position);
				}
				break;
		}
	}

	function toggleWidget() {
		if (isOpen) {
			hide();
		} else {
			show();
		}
	}

	function show() {
		if (!container || !button) return;
		applyPosition([button, container], position);
		isOpen = true;
		if (visibilityTimer) clearTimeout(visibilityTimer);
		container.style.display = "block";
		container.getBoundingClientRect();
		container.style.opacity = "1";
		container.style.transform = "translateY(0) scale(1)";
		button.innerHTML = closeIcon;
		button.setAttribute("aria-label", "Close Askly support chat");
		button.setAttribute("aria-expanded", "true");
		notifyWidget("askly:open");
	}

	function hide() {
		if (!container || !button) return;
		isOpen = false;
		if (visibilityTimer) clearTimeout(visibilityTimer);
		container.style.opacity = "0";
		container.style.transform = "translateY(8px) scale(0.98)";
		visibilityTimer = setTimeout(() => {
			if (container) container.style.display = "none";
		}, 220);
		button.innerHTML = chatBubbleIcon;
		button.setAttribute("aria-label", "Open Askly support chat");
		button.setAttribute("aria-expanded", "false");
		notifyWidget("askly:close");
	}

	function destroy() {
		window.removeEventListener("message", handleMessage);
		window.removeEventListener("popstate", notifyPage);
		window.removeEventListener("hashchange", notifyPage);
		if (restoreSpaNavigation) {
			restoreSpaNavigation();
			restoreSpaNavigation = null;
		}
		if (domReadyListener) {
			document.removeEventListener("DOMContentLoaded", domReadyListener);
			domReadyListener = null;
		}
		if (visibilityTimer) {
			clearTimeout(visibilityTimer);
			visibilityTimer = null;
		}
		if (iframe) {
			iframe.removeEventListener("load", handleIframeLoad);
			iframe.remove();
			iframe = null;
		}
		if (container) {
			container.remove();
			container = null;
		}
		if (button) {
			button.removeEventListener("click", toggleWidget);
			button.remove();
			button = null;
		}
		if (styleElement) {
			styleElement.remove();
			styleElement = null;
		}
		iframeLoaded = false;
		isOpen = false;
		rendered = false;
		if (win[WIDGET_GLOBAL] === widgetApi) win[INSTANCE_MARKER] = false;
	}

	function reinit(newConfig: AsklyWidgetInitConfig) {
		if (win[WIDGET_GLOBAL] !== widgetApi) return;
		destroy();

		if (newConfig.organizationId) {
			organizationId = newConfig.organizationId;
		}
		if (newConfig.position) {
			position = newConfig.position;
			hasExplicitPosition = true;
		}

		win[INSTANCE_MARKER] = true;
		init();
	}

	const widgetApi: AsklyWidgetApi = {
		init: reinit,
		show,
		hide,
		destroy,
	};
	win[WIDGET_GLOBAL] = widgetApi;
	win[INSTANCE_MARKER] = true;

	init();
})();
