import { ConvexError } from "convex/values";

export const newIdempotencyKey = () =>
	globalThis.crypto?.randomUUID?.() ??
	`${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function getErrorMessage(error: unknown, fallback: string): string {
	if (error instanceof ConvexError) {
		const data = error.data;
		if (typeof data === "string") return data;
		if (
			data &&
			typeof data === "object" &&
			"message" in data &&
			typeof (data as { message?: unknown }).message === "string"
		) {
			return (data as { message: string }).message;
		}
	}
	return fallback;
}
