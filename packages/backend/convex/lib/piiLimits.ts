import type { Doc } from "../_generated/dataModel";

type Metadata = Doc<"contactSessions">["metadata"];

const SHORT_LIMIT = 128;

const clip = (value: string | undefined, limit: number): string | undefined =>
	typeof value === "string" && value.length > 0
		? value.slice(0, limit)
		: undefined;

export const limitContactSessionMetadata = (
	metadata: Metadata | undefined,
): Metadata | undefined => {
	if (!metadata) {
		return undefined;
	}

	return {
		userAgent: clip(metadata.userAgent, SHORT_LIMIT),
		language: clip(metadata.language, 35),
		timezone: clip(metadata.timezone, 64),
		screenResolution: clip(metadata.screenResolution, 32),
		viewportSize: clip(metadata.viewportSize, 32),
		timezoneOffset:
			typeof metadata.timezoneOffset === "number" &&
			Number.isFinite(metadata.timezoneOffset) &&
			Math.abs(metadata.timezoneOffset) <= 24 * 60
				? metadata.timezoneOffset
				: undefined,
		cookieEnabled:
			typeof metadata.cookieEnabled === "boolean"
				? metadata.cookieEnabled
				: undefined,
	};
};
