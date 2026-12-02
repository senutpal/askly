import type { ProactiveFireState } from "@workspace/shared/proactive";

const STORAGE_PREFIX = "askly_proactive";

export const proactiveStorageKey = (organizationId: string | null): string =>
	`${STORAGE_PREFIX}_${organizationId ?? "anonymous"}`;

const isFireState = (value: unknown): value is ProactiveFireState => {
	if (typeof value !== "object" || value === null) return false;
	return Object.values(value as Record<string, unknown>).every((record) => {
		if (typeof record !== "object" || record === null) return false;
		const { count, lastFiredAtMs } = record as {
			count?: unknown;
			lastFiredAtMs?: unknown;
		};
		return typeof count === "number" && typeof lastFiredAtMs === "number";
	});
};

export const loadProactiveState = (key: string): ProactiveFireState => {
	if (typeof window === "undefined") return {};
	try {
		const raw = window.sessionStorage.getItem(key);
		if (!raw) return {};
		const parsed: unknown = JSON.parse(raw);
		return isFireState(parsed) ? parsed : {};
	} catch {
		return {};
	}
};

export const saveProactiveState = (
	key: string,
	state: ProactiveFireState,
): void => {
	if (typeof window === "undefined") return;
	try {
		window.sessionStorage.setItem(key, JSON.stringify(state));
	} catch {
		return;
	}
};
