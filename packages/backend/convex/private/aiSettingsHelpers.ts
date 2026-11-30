import { ConvexError } from "convex/values";
import { assertPublicHostname, assertPublicHttpUrl } from "../lib/publicUrl";

export const MAX_API_KEY_LENGTH = 4096;
export const INVALID_BASE_URL_MESSAGE =
	"Base URL must be a public http(s) URL.";

export const normalizeApiKey = (value: string | undefined) => {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
};

export const normalizeModel = (value: string) => {
	const trimmed = value.trim();

	if (!trimmed) {
		throw new ConvexError({
			code: "INVALID_MODEL",
			message: "Choose a model.",
		});
	}

	return trimmed;
};

export const normalizeBaseUrl = async (value: string | undefined) => {
	const trimmed = value?.trim();

	if (!trimmed) {
		return undefined;
	}

	try {
		assertPublicHttpUrl(trimmed);
		await assertPublicHostname(new URL(trimmed).hostname);
	} catch {
		throw new ConvexError({
			code: "INVALID_BASE_URL",
			message: INVALID_BASE_URL_MESSAGE,
		});
	}

	return trimmed.replace(/\/+$/, "");
};
