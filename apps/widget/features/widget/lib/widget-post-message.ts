"use client";

import {
	type AsklyMessageType,
	createAsklyMessage,
	type WidgetPosition,
} from "@workspace/shared/post-message";

export type { AsklyMessageType } from "@workspace/shared/post-message";
export { isAsklyMessage } from "@workspace/shared/post-message";

const HOST_ORIGIN_PARAM = "hostOrigin";

const parseOrigin = (value: string | null): string | null => {
	if (!value) return null;
	try {
		return new URL(value).origin;
	} catch {
		return null;
	}
};

const explicitHostOrigin = (): string | null => {
	if (typeof window === "undefined") return null;
	try {
		return parseOrigin(
			new URL(window.location.href).searchParams.get(HOST_ORIGIN_PARAM),
		);
	} catch {
		return null;
	}
};

const referrerOrigin = (): string | null => {
	if (typeof document === "undefined" || !document.referrer) {
		return null;
	}
	try {
		return new URL(document.referrer).origin;
	} catch {
		return null;
	}
};

export const getParentOrigin = (): string | null =>
	explicitHostOrigin() ?? referrerOrigin();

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
