import {
	type FingerprintCitation,
	normalizeAnswerText,
	sourceIdentityOf,
} from "./answerFingerprint";

export const ANSWER_CONFLICT_TYPES = [
	"source_revision_conflict",
	"source_duplicate_conflict",
	"answer_conflict",
] as const;

export type AnswerConflictType = (typeof ANSWER_CONFLICT_TYPES)[number];

export type AnswerConflict = {
	type: AnswerConflictType;
	sources: string[];
	detail: string;
};

export type PriorAnswer = {
	question: string;
	answer: string;
};

export type PriorAnswerMessage = {
	id: string;
	role: string;
	text: string;
	order: number;
};

export const normalizeQuestion = (question: string): string =>
	normalizeAnswerText(question);

const distinct = (values: string[]): string[] => [...new Set(values)];

export const detectCitationConflicts = (
	citations: FingerprintCitation[],
): AnswerConflict[] => {
	const groups = new Map<string, FingerprintCitation[]>();
	for (const citation of citations) {
		const key = sourceIdentityOf(citation);
		const bucket = groups.get(key) ?? [];
		bucket.push(citation);
		groups.set(key, bucket);
	}

	const conflicts: AnswerConflict[] = [];
	for (const [identity, bucket] of groups) {
		if (bucket.length < 2) continue;

		const hashes = distinct(
			bucket
				.map((citation) => citation.sourceContentHash ?? "")
				.filter((hash) => hash.length > 0),
		);
		if (hashes.length > 1) {
			conflicts.push({
				type: "source_revision_conflict",
				sources: [identity],
				detail:
					"Same source cited with conflicting content versions. Verify against the latest revision.",
			});
			continue;
		}

		const snippets = distinct(
			bucket.map((citation) => normalizeAnswerText(citation.snippet ?? "")),
		);
		if (snippets.length > 1) {
			conflicts.push({
				type: "source_duplicate_conflict",
				sources: [identity],
				detail:
					"Same source cited with conflicting excerpts. Verify which excerpt is current.",
			});
		}
	}

	return conflicts;
};

export const collectPriorAnswers = (
	messages: PriorAnswerMessage[],
	excludeId: string,
): PriorAnswer[] => {
	const ordered = [...messages].sort((a, b) => a.order - b.order);
	const priorAnswers: PriorAnswer[] = [];
	let pendingQuestion = "";

	for (const message of ordered) {
		if (message.id === excludeId) continue;
		const text = message.text.trim();
		if (message.role === "user") {
			if (text.length > 0) pendingQuestion = text;
			continue;
		}
		if (message.role === "assistant" && text.length > 0) {
			priorAnswers.push({ question: pendingQuestion, answer: text });
		}
	}

	return priorAnswers;
};

const stripCitationMarkers = (text: string): string =>
	normalizeAnswerText(text)
		.replace(/\[\d+\]/g, "")
		.replace(/\s+/g, " ")
		.trim();

export const detectAnswerConflict = (
	priorAnswers: PriorAnswer[],
	question: string,
	answer: string,
): AnswerConflict[] => {
	const normalizedQuestion = normalizeQuestion(question);
	const normalizedAnswer = stripCitationMarkers(answer);
	if (normalizedQuestion.length === 0 || normalizedAnswer.length === 0) {
		return [];
	}

	const conflicting = priorAnswers.filter(
		(prior) =>
			normalizeQuestion(prior.question) === normalizedQuestion &&
			stripCitationMarkers(prior.answer) !== normalizedAnswer,
	);

	if (conflicting.length === 0) return [];

	return [
		{
			type: "answer_conflict",
			sources: conflicting.map((prior) => prior.answer.slice(0, 80)),
			detail:
				"Same question was answered differently before. Review for inconsistency.",
		},
	];
};

export const detectAnswerConflicts = (args: {
	priorAnswers: PriorAnswer[];
	question: string;
	answer: string;
	citations: FingerprintCitation[];
}): AnswerConflict[] => [
	...detectCitationConflicts(args.citations),
	...detectAnswerConflict(args.priorAnswers, args.question, args.answer),
];
