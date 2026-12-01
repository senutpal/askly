import type { UIMessage } from "@convex-dev/agent/react";

const AI_AGENT_NAME = "Askly";

export const getAuthorLabel = (message: UIMessage): string => {
	if (message.role === "user") return "Visitor";
	if (message.agentName && message.agentName !== AI_AGENT_NAME) {
		return message.agentName;
	}
	return "Askly AI";
};

export const formatMessageTime = (timestamp: number): string =>
	new Date(timestamp).toLocaleTimeString([], {
		hour: "numeric",
		minute: "2-digit",
	});

export const getFirstResponseWait = (messages: UIMessage[]): number | null => {
	const ordered = [...messages].sort(
		(a, b) => a._creationTime - b._creationTime,
	);
	const firstVisitor = ordered.find((message) => message.role === "user");
	if (!firstVisitor) return null;

	const firstReply = ordered
		.filter((message) => message._creationTime > firstVisitor._creationTime)
		.find((message) => message.role === "assistant");
	if (!firstReply) return null;

	return firstReply._creationTime - firstVisitor._creationTime;
};

export const formatWaitTime = (durationMs: number): string => {
	const seconds = Math.max(0, Math.round(durationMs / 1000));
	if (seconds < 60) return `${seconds}s`;

	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m`;

	const hours = Math.floor(minutes / 60);
	return `${hours}h ${minutes % 60}m`;
};
