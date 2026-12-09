import { VapiClient, VapiError } from "@vapi-ai/server-sdk";
import {
	callAssistantMatchesSaved,
	callMatchesTicket,
	hasAssistantBehavior,
	providerTranscriptExceedsLimits,
	transcriptFromProvider,
	type VoiceProviderCall,
	type VoiceTranscriptEntry,
} from "./voiceTranscript";

const TRANSCRIPT_GRACE_MS = 60_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const assistantUpdatedAfterCall = (
	saved: Record<string, unknown>,
	call: VoiceProviderCall,
): boolean => {
	const updatedAt =
		typeof saved.updatedAt === "string" ? Date.parse(saved.updatedAt) : NaN;
	const createdAt = call.createdAt ? Date.parse(call.createdAt) : NaN;
	return (
		Number.isFinite(updatedAt) &&
		Number.isFinite(createdAt) &&
		updatedAt > createdAt
	);
};

const assistantMatchesSaved = async (
	client: VapiClient,
	call: VoiceProviderCall,
	assistantId: string,
): Promise<"match" | "invalid" | "unavailable"> => {
	let saved: unknown;
	try {
		saved = await client.assistants.get(assistantId);
	} catch (error) {
		if (error instanceof VapiError && error.statusCode === 404) {
			return "invalid";
		}
		return "unavailable";
	}
	if (!isRecord(saved) || Object.keys(saved).length === 0) return "invalid";
	if (!hasAssistantBehavior(saved)) return "invalid";
	if (call.assistant === undefined || call.assistant === null) {
		return "match";
	}
	if (!isRecord(call.assistant)) {
		return "invalid";
	}
	if (assistantUpdatedAfterCall(saved, call)) return "match";
	return callAssistantMatchesSaved(call.assistant, saved) ? "match" : "invalid";
};

export type VoiceCallSnapshot =
	| { kind: "pending" }
	| { kind: "invalid" }
	| { kind: "unavailable" }
	| { kind: "oversized" }
	| { kind: "empty"; final: boolean }
	| { kind: "transcript"; entries: VoiceTranscriptEntry[] };

export const loadVoiceCall = async (args: {
	token: string;
	callId: string;
	expected: {
		assistantId: string;
		ticket: string;
		ticketCreatedAt: number;
		ticketExpiresAt: number;
	};
}): Promise<VoiceCallSnapshot> => {
	const vapiClient = new VapiClient({ token: args.token });
	let call: Awaited<ReturnType<typeof vapiClient.calls.get>>;
	try {
		call = await vapiClient.calls.get(args.callId);
	} catch (error) {
		if (error instanceof VapiError && error.statusCode === 404) {
			return { kind: "invalid" };
		}
		return { kind: "unavailable" };
	}

	const providerCall = call as VoiceProviderCall;
	if (
		!callMatchesTicket(providerCall, {
			...args.expected,
			callId: args.callId,
		})
	) {
		return { kind: "invalid" };
	}
	const assistantCheck = await assistantMatchesSaved(
		vapiClient,
		providerCall,
		args.expected.assistantId,
	);
	if (assistantCheck === "invalid") return { kind: "invalid" };
	if (assistantCheck === "unavailable") return { kind: "unavailable" };

	if (call.status !== "ended") {
		return { kind: "pending" };
	}

	const artifactMessages = call.artifact?.messages;
	const providerMessages = (
		artifactMessages && artifactMessages.length > 0
			? artifactMessages
			: (call.messages ?? [])
	).map((item) => ({
		role: item.role,
		message:
			"message" in item && typeof item.message === "string"
				? item.message
				: undefined,
		isFiltered: "isFiltered" in item && item.isFiltered === true,
	}));

	if (providerTranscriptExceedsLimits(providerMessages)) {
		return { kind: "oversized" };
	}

	const entries = transcriptFromProvider(providerMessages);
	if (entries.length > 0) {
		return { kind: "transcript", entries };
	}

	const endedAt = call.endedAt ? Date.parse(call.endedAt) : Number.NaN;
	const final =
		Number.isFinite(endedAt) && Date.now() - endedAt >= TRANSCRIPT_GRACE_MS;
	return { kind: "empty", final };
};
