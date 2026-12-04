import { ConvexError } from "convex/values";

export const AI_AGENT_NAME = "Askly";

export const humanAgentName = (message: {
	role: string;
	agentName?: string;
}): string | undefined => {
	if (message.role !== "assistant" || message.agentName === AI_AGENT_NAME) {
		return undefined;
	}
	const name = (message.agentName ?? "").trim();
	if (!name) return "Support team";
	if (name === "Voice assistant") return name;
	return `${name} · Support team`;
};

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
