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

(() => {
	const win = asklyWindow();
	if (win[INSTANCE_MARKER]) {
		return;
	}

	let iframe: HTMLIFrameElement | null = null;
	let container: HTMLDivElement | null = null;
	let button: HTMLButtonElement | null = null;
	let isOpen = false;
	let iframeLoaded = false;
	let rendered = false;
	let visibilityTimer: ReturnType<typeof setTimeout> | null = null;
	let organizationId: string | null = null;
	let position: WidgetPosition = EMBED_CONFIG.DEFAULT_POSITION;
	let hasExplicitPosition = false;
	let domReadyListener: (() => void) | null = null;
	let restoreSpaNavigation: (() => void) | null = null;

	const handleMouseEnter = () => {
		if (button) button.style.transform = "scale(1.05)";
	};

	const handleMouseLeave = () => {
		if (button) button.style.transform = "scale(1)";
	};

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
		if (document.readyState === "loading") {
			domReadyListener = render;
			document.addEventListener("DOMContentLoaded", render, { once: true });
		} else {
			render();
		}
	}

	function render() {
		if (rendered) {
			return;
		}
		rendered = true;

		button = document.createElement("button");
		button.id = BUTTON_ID;
		button.type = "button";
		button.setAttribute("aria-label", "Open Askly support chat");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = chatBubbleIcon;
		button.style.cssText = buttonStyles(position);

		button.addEventListener("click", toggleWidget);
		button.addEventListener("mouseenter", handleMouseEnter);
		button.addEventListener("mouseleave", handleMouseLeave);

		container = document.createElement("div");
		container.id = CONTAINER_ID;
		container.style.cssText = containerStyles(position);

		iframe = document.createElement("iframe");
		iframe.title = "Askly support chat";
		iframe.loading = "eager";
		iframe.setAttribute(
			"sandbox",
			"allow-scripts allow-forms allow-same-origin allow-popups",
		);
		iframe.style.cssText = "width: 100%; height: 100%; border: none;";
		iframe.allow = "microphone; clipboard-read; clipboard-write";
		iframe.addEventListener("load", handleIframeLoad);

		container.appendChild(iframe);

		applyPosition([button, container], position);

		document.body.appendChild(button);
		document.body.appendChild(container);

		window.addEventListener("message", handleMessage);
		window.addEventListener("popstate", notifyPage);
		window.addEventListener("hashchange", notifyPage);
		restoreSpaNavigation = createSpaNavigationHook(notifyPage);
		applyPosition([button, container], position);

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
		if (!fromHost && !fromWidget) {
			return;
		}

		if (!isAsklyMessage(event.data)) {
			return;
		}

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
		if (container && button) {
			applyPosition([button, container], position);
			isOpen = true;
			if (visibilityTimer) {
				clearTimeout(visibilityTimer);
				visibilityTimer = null;
			}
			container.style.display = "block";
			visibilityTimer = setTimeout(() => {
				if (container) {
					container.style.opacity = "1";
					container.style.transform = "translateY(0)";
				}
			}, 10);
			button.innerHTML = closeIcon;
			button.setAttribute("aria-label", "Close Askly support chat");
			button.setAttribute("aria-expanded", "true");
			notifyWidget("askly:open");
		}
	}

	function hide() {
		if (container && button) {
			isOpen = false;
			if (visibilityTimer) {
				clearTimeout(visibilityTimer);
				visibilityTimer = null;
			}
			container.style.opacity = "0";
			container.style.transform = "translateY(10px)";
			visibilityTimer = setTimeout(() => {
				if (container) container.style.display = "none";
			}, 300);
			button.innerHTML = chatBubbleIcon;
			button.style.background = "#3b82f6";
			button.setAttribute("aria-label", "Open Askly support chat");
			button.setAttribute("aria-expanded", "false");
			notifyWidget("askly:close");
		}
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
			button.removeEventListener("mouseenter", handleMouseEnter);
			button.removeEventListener("mouseleave", handleMouseLeave);
			button.remove();
			button = null;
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
