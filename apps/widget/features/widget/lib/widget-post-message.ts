"use client";

export const ASKLY_MESSAGE_TYPES = [
	"askly:open",
	"askly:close",
	"askly:toggle",
] as const;

export type AsklyMessageType = (typeof ASKLY_MESSAGE_TYPES)[number];

export interface AsklyMessage {
	type: AsklyMessageType;
}

export const isAsklyMessage = (data: unknown): data is AsklyMessage => {
	if (typeof data !== "object" || data === null) {
		return false;
	}
	const type = (data as { type?: unknown }).type;
	return (
		typeof type === "string" &&
		(ASKLY_MESSAGE_TYPES as readonly string[]).includes(type)
	);
};

export const getParentOrigin = (): string => {
	try {
		if (document.referrer) {
			return new URL(document.referrer).origin;
		}
	} catch {
		return "*";
	}
	return "*";
};

export const postToParent = (type: AsklyMessageType): void => {
	if (typeof window === "undefined" || window.parent === window) {
		return;
	}
	window.parent.postMessage({ type } satisfies AsklyMessage, getParentOrigin());
};
