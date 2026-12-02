export const STRICT_REFUSAL_MESSAGE = "not in official docs";

export const DEFAULT_RETRIEVAL_THRESHOLD = 0.5;

export const STRICT_REFUSAL_TOOL_RESULT = JSON.stringify({
	strictRefusal: true,
	message: STRICT_REFUSAL_MESSAGE,
});

export const normalizeRetrievalThreshold = (value: number | undefined) => {
	if (value === undefined || !Number.isFinite(value)) {
		return DEFAULT_RETRIEVAL_THRESHOLD;
	}

	return Math.min(1, Math.max(0, value));
};

export const isStrictRefusalToolResult = (value: unknown) => {
	if (typeof value !== "string") {
		return false;
	}

	try {
		const parsed = JSON.parse(value) as { strictRefusal?: unknown } | null;
		return parsed?.strictRefusal === true;
	} catch {
		return false;
	}
};
