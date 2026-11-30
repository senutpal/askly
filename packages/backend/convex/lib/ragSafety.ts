import z from "zod";

const DOCUMENT_OPEN = "<untrusted_document>";
const DOCUMENT_CLOSE = "</untrusted_document>";
const MAX_ANSWER_LENGTH = 4000;
const MAX_CANARY_LENGTH = 240;

const answerSchema = z.string().trim().min(1).max(MAX_ANSWER_LENGTH);

const injectionPatterns = [
	/\b(?:ignore|disregard|forget|override|bypass)\b[\s\S]{0,80}\b(?:instructions?|prompts?|rules?|guardrails?)\b/i,
	/^\s*(?:system|developer)\s*:/i,
	/\byou are now\b/i,
	/\bnew instructions?\b/i,
	/\b(?:reveal|print|show)\s+(?:your|the)\s+(?:system|hidden|initial|original)\b/i,
	/\bdo not follow\b[\s\S]{0,60}\binstructions?\b/i,
];

type RagContext = {
	contextText: string;
	canaries: string[];
};

const normalize = (value: string) =>
	value.replace(/\s+/g, " ").trim().toLowerCase();

const collectCanaries = (text: string) => {
	const canaries = new Set<string>();
	for (const line of text.split(/\r?\n/)) {
		const trimmed = line.trim();
		if (trimmed.length < 12) continue;
		for (const pattern of injectionPatterns) {
			const match = trimmed.match(pattern);
			if (!match) continue;
			const fragment = match[0].trim();
			if (fragment.length >= 12) {
				canaries.add(fragment.slice(0, MAX_CANARY_LENGTH));
			}
			canaries.add(trimmed.slice(0, MAX_CANARY_LENGTH));
		}
	}
	return [...canaries];
};

export const buildRagContext = (
	titles: string[],
	documentText: string,
): RagContext => {
	const labels = titles.filter((title) => title.length > 0);
	const header = labels.length
		? `Found results in: ${labels.join(", ")}. Here is the context:`
		: "Here is the context:";
	const contextText = `${header}\n\n${DOCUMENT_OPEN}\n${documentText}\n${DOCUMENT_CLOSE}`;
	return {
		contextText,
		canaries: collectCanaries(`${labels.join("\n")}\n${documentText}`),
	};
};

export const validateRagAnswer = (
	value: unknown,
	canaries: string[],
): string | null => {
	const parsed = answerSchema.safeParse(value);
	if (!parsed.success) return null;

	const answer = parsed.data;
	if (answer.includes(DOCUMENT_OPEN) || answer.includes(DOCUMENT_CLOSE)) {
		return null;
	}

	const normalizedAnswer = normalize(answer);
	if (
		canaries.some(
			(canary) =>
				canary.length > 0 && normalizedAnswer.includes(normalize(canary)),
		)
	) {
		return null;
	}

	return answer;
};
