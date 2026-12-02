import {
	type AsklyMessageType,
	type AsklyPageContext,
	createAsklyMessage,
	isAsklyMessage,
	isWidgetPosition,
	type WidgetPosition,
} from "@workspace/shared/post-message";
import { EMBED_CONFIG } from "./config";
import { chatBubbleIcon, closeIcon } from "./icons";
import { currentPageContext } from "./page-context";
import { applyPosition, buttonStyles, containerStyles } from "./position";

(() => {
	let iframe: HTMLIFrameElement | null = null;
	let container: HTMLDivElement | null = null;
	let button: HTMLButtonElement | null = null;
	let isOpen = false;
	let iframeLoaded = false;
	let visibilityTimer: ReturnType<typeof setTimeout> | null = null;
	let organizationId: string | null = null;
	let position: WidgetPosition = EMBED_CONFIG.DEFAULT_POSITION;
	let hasExplicitPosition = false;
	let domReadyListener: (() => void) | null = null;
	const handleMouseEnter = () => {
		if (button) button.style.transform = "scale(1.05)";
	};

	const handleMouseLeave = () => {
		if (button) button.style.transform = "scale(1)";
	};

	const currentScript = document.currentScript as HTMLScriptElement;
	if (currentScript) {
		organizationId = currentScript.getAttribute("data-organization-id");
		const attrPosition = currentScript.getAttribute("data-position");
		if (isWidgetPosition(attrPosition)) {
			position = attrPosition;
			hasExplicitPosition = true;
		}
	} else {
		const scripts = document.querySelectorAll('script[src*="embed"]');
		const embedScript = Array.from(scripts).find((script) =>
			script.hasAttribute("data-organization-id"),
		) as HTMLScriptElement;

		if (embedScript) {
			organizationId = embedScript.getAttribute("data-organization-id");
			const attrPosition = embedScript.getAttribute("data-position");
			if (isWidgetPosition(attrPosition)) {
				position = attrPosition;
				hasExplicitPosition = true;
			}
		}
	}

	if (!organizationId) {
		console.error("Askly Widget: data-organization-id attribute is required");
		return;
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
		button = document.createElement("button");
		button.id = "askly-widget-button";
		button.type = "button";
		button.setAttribute("aria-label", "Open Askly support chat");
		button.setAttribute("aria-expanded", "false");
		button.innerHTML = chatBubbleIcon;
		button.style.cssText = buttonStyles(position);

		button.addEventListener("click", toggleWidget);
		button.addEventListener("mouseenter", handleMouseEnter);
		button.addEventListener("mouseleave", handleMouseLeave);

		container = document.createElement("div");
		container.id = "askly-widget-container";
		container.style.cssText = containerStyles(position);

		iframe = document.createElement("iframe");
		iframe.title = "Askly support chat";
		iframe.loading = "eager";
		iframe.setAttribute(
			"sandbox",
			"allow-scripts allow-forms allow-same-origin allow-popups",
		);
		iframe.style.cssText = `
      width: 100%;
      height: 100%;
      border: none;
    `;
		iframe.allow = "microphone; clipboard-read; clipboard-write";
		iframe.addEventListener("load", () => {
			iframeLoaded = true;
			applyPosition([button, container], position);
			notifyPage();
		});

		container.appendChild(iframe);

		applyPosition([button, container], position);

		document.body.appendChild(button);
		document.body.appendChild(container);

		window.addEventListener("message", handleMessage);
		window.addEventListener("popstate", notifyPage);
		window.addEventListener("hashchange", notifyPage);
		applyPosition([button, container], position);

		iframe.src = buildWidgetUrl();
	}

	function buildWidgetUrl(): string {
		if (!organizationId) {
			throw new Error("Askly Widget: organization id is required");
		}
		const params = new URLSearchParams();
		params.append("organizationId", organizationId);
		return `${EMBED_CONFIG.WIDGET_URL}?${params.toString()}`;
	}

	function handleMessage(event: MessageEvent) {
		let widgetOrigin: string;
		try {
			widgetOrigin = new URL(EMBED_CONFIG.WIDGET_URL).origin;
		} catch (error) {
			console.error("Askly Widget: Invalid WIDGET_URL configuration", error);
			return;
		}

		const fromHost =
			event.origin === window.location.origin && event.source === window;
		const fromWidget =
			event.origin === widgetOrigin &&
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

	function notifyWidget(type: AsklyMessageType, page?: AsklyPageContext) {
		if (!iframeLoaded || !iframe?.contentWindow) {
			return;
		}
		try {
			const target = new URL(EMBED_CONFIG.WIDGET_URL).origin;
			const message = createAsklyMessage(
				type,
				undefined,
				undefined,
				page?.pageUrl,
				page?.pageTitle,
			);
			iframe.contentWindow.postMessage(message, target);
		} catch {
			return;
		}
	}
	function notifyPage() {
		notifyWidget("askly:page", currentPageContext());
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
		if (domReadyListener) {
			document.removeEventListener("DOMContentLoaded", domReadyListener);
			domReadyListener = null;
		}
		if (visibilityTimer) {
			clearTimeout(visibilityTimer);
			visibilityTimer = null;
		}
		if (container) {
			container.remove();
			container = null;
			iframe = null;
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
	}

	function reinit(newConfig: {
		organizationId?: string;
		position?: WidgetPosition;
	}) {
		destroy();

		if (newConfig.organizationId) {
			organizationId = newConfig.organizationId;
		}
		if (newConfig.position) {
			position = newConfig.position;
			hasExplicitPosition = true;
		}

		init();
	}

	const widgetApi = {
		init: reinit,
		show,
		hide,
		destroy,
	};
	(window as typeof window & { AsklyWidget: typeof widgetApi }).AsklyWidget =
		widgetApi;

	init();
})();
