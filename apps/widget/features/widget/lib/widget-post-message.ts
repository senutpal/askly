"use client";

import {
	type AsklyMessageType,
	createAsklyMessage,
	type WidgetPosition,
} from "@workspace/shared/post-message";

export type { AsklyMessageType } from "@workspace/shared/post-message";
export { isAsklyMessage } from "@workspace/shared/post-message";

export const getParentOrigin = (): string | null => {
	if (typeof document === "undefined" || !document.referrer) {
		return null;
	}
	try {
		return new URL(document.referrer).origin;
	} catch {
		return null;
	}
};

export const postToParent = (type: AsklyMessageType): void => {
	if (typeof window === "undefined" || window.parent === window) {
		return;
	}
	const targetOrigin = getParentOrigin();
	if (targetOrigin === null) {
		return;
	}
	window.parent.postMessage(createAsklyMessage(type), targetOrigin);
};

export const postPositionToParent = (position: WidgetPosition): void => {
	if (typeof window === "undefined" || window.parent === window) {
		return;
	}
	const targetOrigin = getParentOrigin();
	if (targetOrigin === null) {
		return;
	}
	window.parent.postMessage(
		createAsklyMessage("askly:position", undefined, position),
		targetOrigin,
	);
};
