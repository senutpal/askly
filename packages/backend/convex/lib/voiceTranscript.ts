import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { sha256Hex } from "./answerFingerprint";

export const MAX_ENTRY_CHARS = 4_000;
export const MAX_TRANSCRIPT_ENTRIES = 1_200;
export const MAX_TRANSCRIPT_CHARS = 200_000;
export const MAX_CHUNKS_PER_RUN = 4;
export const MAX_MERGE_CHUNKS = 64;
export const VOICE_LOCK_KEY = "merge";

const MAX_CHUNK_MESSAGES = 80;
const MAX_CHUNK_CHARS = 32_000;

export const voiceTranscriptEntryValidator = v.object({
	role: v.union(v.literal("user"), v.literal("assistant")),
	text: v.string(),
	startTurn: v.boolean(),
});

export interface VoiceTranscriptEntry {
	role: "user" | "assistant";
	text: string;
	startTurn: boolean;
}

export interface ProviderMessage {
	role?: string;
	message?: string;
	isFiltered?: boolean;
}

export interface VoiceProviderCall {
	id?: string;
	type?: string;
	assistantId?: string;
	assistant?: Record<string, unknown>;
	status?: string;
	createdAt?: string;
	endedAt?: string;
	assistantOverrides?: { metadata?: unknown } & Record<string, unknown>;
	squadId?: string | null;
	squad?: unknown;
	workflowId?: string | null;
	workflow?: unknown;
}

const ASSISTANT_BEHAVIOR_KEYS = new Set([
	"model",
	"transcriber",
	"voice",
	"firstMessage",
	"firstMessageMode",
	"firstMessageInterruptionsEnabled",
	"endCallMessage",
	"endCallPhrases",
	"endCallFunctionEnabled",
	"server",
	"serverUrl",
	"serverUrlSecret",
	"hooks",
	"analysisPlan",
	"compliancePlan",
	"startSpeakingPlan",
	"stopSpeakingPlan",
	"silenceTimeoutSeconds",
	"maxDurationSeconds",
	"backgroundSound",
	"backgroundSpeechDenoisingPlan",
	"voicemailDetection",
	"voicemailMessage",
	"recordingEnabled",
	"modelOutputInMessagesEnabled",
	"variableValues",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const valuesMatch = (actual: unknown, expected: unknown): boolean => {
	if (Array.isArray(actual)) {
		return (
			Array.isArray(expected) &&
			actual.length === expected.length &&
			actual.every((item, index) => valuesMatch(item, expected[index]))
		);
	}
	if (isRecord(actual)) {
		return (
			isRecord(expected) &&
			Object.entries(actual).every(
				([key, value]) => key in expected && valuesMatch(value, expected[key]),
			)
		);
	}
	return actual === expected;
};

export const hasAssistantBehavior = (assistant: Record<string, unknown>) =>
	Object.keys(assistant).some((key) => ASSISTANT_BEHAVIOR_KEYS.has(key));

export const callAssistantMatchesSaved = (
	callAssistant: Record<string, unknown>,
	savedAssistant: Record<string, unknown>,
): boolean =>
	Object.entries(callAssistant).every(
		([key, value]) =>
			!ASSISTANT_BEHAVIOR_KEYS.has(key) ||
			(key in savedAssistant && valuesMatch(value, savedAssistant[key])),
	);

const metadataValue = (metadata: unknown, key: string) => {
	if (typeof metadata !== "object" || metadata === null) return undefined;
	const value = (metadata as Record<string, unknown>)[key];
	return typeof value === "string" ? value : undefined;
};

const overridesOnlyMetadata = (
	overrides: VoiceProviderCall["assistantOverrides"],
) => {
	if (overrides === undefined || overrides === null) return true;
	if (typeof overrides !== "object") return false;
	return Object.keys(overrides).every((key) => key === "metadata");
};

export const callMatchesTicket = (
	call: VoiceProviderCall,
	expected: {
		callId: string;
		assistantId: string;
		ticket: string;
		ticketCreatedAt: number;
		ticketExpiresAt: number;
	},
): boolean => {
	const metadata = call.assistantOverrides?.metadata;
	const createdAt = call.createdAt ? Date.parse(call.createdAt) : Number.NaN;
	const transientAssistantId =
		typeof call.assistant === "object" && call.assistant !== null
			? call.assistant.id
			: undefined;
	return (
		call.id === expected.callId &&
		call.type === "webCall" &&
		typeof call.assistantId === "string" &&
		call.assistantId.length > 0 &&
		call.assistantId === expected.assistantId &&
		(transientAssistantId === undefined ||
			transientAssistantId === expected.assistantId) &&
		call.squadId == null &&
		call.squad == null &&
		call.workflowId == null &&
		call.workflow == null &&
		overridesOnlyMetadata(call.assistantOverrides) &&
		metadataValue(metadata, "callTicket") === expected.ticket &&
		Number.isFinite(createdAt) &&
		createdAt >= expected.ticketCreatedAt - 60_000 &&
		createdAt <= expected.ticketExpiresAt
	);
};

export const normalizeVoiceText = (text: string) =>
	text.replace(/\s+/g, " ").trim();

const providerRole = (
	role: string | undefined,
): VoiceTranscriptEntry["role"] | null => {
	if (role === "user") return "user";
	if (role === "bot" || role === "assistant") return "assistant";
	return null;
};

export const providerTranscriptExceedsLimits = (
	messages: ProviderMessage[],
): boolean => {
	let entries = 0;
	let chars = 0;
	for (const message of messages) {
		if (message.isFiltered) continue;
		if (!providerRole(message.role)) continue;
		const text =
			typeof message.message === "string"
				? normalizeVoiceText(message.message)
				: "";
		if (text.length === 0) continue;
		if (text.length > MAX_ENTRY_CHARS) return true;
		entries += 1;
		chars += text.length;
		if (entries > MAX_TRANSCRIPT_ENTRIES) return true;
		if (chars > MAX_TRANSCRIPT_CHARS) return true;
	}
	return false;
};

export const transcriptFromProvider = (
	messages: ProviderMessage[],
): VoiceTranscriptEntry[] => {
	const entries: VoiceTranscriptEntry[] = [];
	for (const message of messages) {
		if (message.isFiltered) continue;
		const role = providerRole(message.role);
		if (!role) continue;
		const text =
			typeof message.message === "string"
				? normalizeVoiceText(message.message)
				: "";
		if (text.length === 0) continue;
		entries.push({
			role,
			text,
			startTurn: role === "user",
		});
	}
	return entries;
};

export const chunkTranscript = (
	entries: VoiceTranscriptEntry[],
): VoiceTranscriptEntry[][] => {
	const chunks: VoiceTranscriptEntry[][] = [];
	let current: VoiceTranscriptEntry[] = [];
	let chars = 0;
	for (const entry of entries) {
		const nextChars = chars + entry.text.length;
		if (
			current.length > 0 &&
			(current.length >= MAX_CHUNK_MESSAGES || nextChars > MAX_CHUNK_CHARS)
		) {
			chunks.push(current);
			current = [];
			chars = 0;
		}
		current.push(entry);
		chars += entry.text.length;
	}
	if (current.length > 0) chunks.push(current);
	return chunks;
};

const chunkPayload = (entries: VoiceTranscriptEntry[]) =>
	JSON.stringify(
		entries.map((entry) => [entry.role, entry.text, entry.startTurn]),
	);

export const transcriptSnapshotHashes = async (
	chunks: VoiceTranscriptEntry[][],
) => {
	const chunkHashes = await Promise.all(
		chunks.map((chunk) => sha256Hex(chunkPayload(chunk))),
	);
	const transcriptHash = await sha256Hex(chunkHashes.join("\n"));
	return { chunkHashes, transcriptHash };
};

export const voiceLockThreadId = (
	contactSessionId: Id<"contactSessions">,
	callId: string,
) => `voice:${contactSessionId}:${callId}`;
