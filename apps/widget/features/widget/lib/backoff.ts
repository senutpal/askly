const BASE_DELAY_MS = 500;
const MAX_DELAY_MS = 8000;

export const backoffDelay = (attempt: number) =>
	Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** Math.max(0, attempt));
