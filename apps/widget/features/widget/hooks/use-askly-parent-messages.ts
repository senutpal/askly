"use client";

import { useSetAtom } from "jotai";
import { useEffect } from "react";
import {
	challengeTokenAtom,
	proactivePageTitleAtom,
	proactivePageUrlAtom,
	widgetOpenAtom,
} from "../atoms/widget-atoms";
import { getParentOrigin, isAsklyMessage } from "../lib/widget-post-message";

export const useAsklyParentMessages = () => {
	const setWidgetOpen = useSetAtom(widgetOpenAtom);
	const setChallengeToken = useSetAtom(challengeTokenAtom);
	const setProactivePageUrl = useSetAtom(proactivePageUrlAtom);
	const setProactivePageTitle = useSetAtom(proactivePageTitleAtom);

	useEffect(() => {
		const handleMessage = (event: MessageEvent) => {
			if (event.source !== window.parent) {
				return;
			}
			const expectedOrigin = getParentOrigin();
			if (expectedOrigin === null || event.origin !== expectedOrigin) {
				return;
			}
			if (!isAsklyMessage(event.data)) {
				return;
			}

			switch (event.data.type) {
				case "askly:open":
					setWidgetOpen(true);
					if (typeof event.data.challengeToken === "string") {
						setChallengeToken(event.data.challengeToken);
					}
					break;
				case "askly:close":
					setWidgetOpen(false);
					break;
				case "askly:toggle":
					setWidgetOpen((open) => !open);
					break;
				case "askly:page":
					setProactivePageUrl(
						typeof event.data.pageUrl === "string" ? event.data.pageUrl : "",
					);
					setProactivePageTitle(
						typeof event.data.pageTitle === "string"
							? event.data.pageTitle
							: "",
					);
					break;
			}
		};

		window.addEventListener("message", handleMessage);
		return () => window.removeEventListener("message", handleMessage);
	}, [
		setWidgetOpen,
		setChallengeToken,
		setProactivePageUrl,
		setProactivePageTitle,
	]);
};
