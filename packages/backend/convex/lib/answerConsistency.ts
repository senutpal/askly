import {
	type AnswerConflict,
	detectAnswerConflicts,
	type PriorAnswer,
} from "./answerConflicts";
import {
	ANSWER_FINGERPRINT_VERSION,
	computeAnswerFingerprint,
	type FingerprintCitation,
} from "./answerFingerprint";
import {
	emptySourceLinkHealthSnapshot,
	type SourceLinkHealth,
	type SourceLinkHealthSnapshot,
	summarizeSourceLinkHealth,
} from "./sourceLinkHealth";

export type ConsistencyCitation = FingerprintCitation & {
	chunk?: string;
	score?: number;
	confidence?: number | null;
	sourceLinkHealth?: SourceLinkHealth;
	sourceLastVerified?: number;
};

export type AnswerConsistency = {
	answerFingerprint: string;
	fingerprintVersion: number;
	conflictDetected: boolean;
	conflicts: AnswerConflict[];
	lastVerified: number;
	sourceLinkHealth: SourceLinkHealthSnapshot;
};

export const ANSWER_CONSISTENCY_PROVIDER_KEY = "askly";

export const citationLinkHealth = (
	citation: ConsistencyCitation,
): SourceLinkHealth => {
	if (!citation.url) return "no-link";
	return citation.sourceLinkHealth ?? "unknown";
};

export const buildAnswerConsistency = async (args: {
	text: string;
	citations: ConsistencyCitation[];
	question: string;
	priorAnswers: PriorAnswer[];
	lastVerified: number;
}): Promise<AnswerConsistency> => {
	const answerFingerprint = await computeAnswerFingerprint(
		args.text,
		args.citations,
	);

	const conflicts = detectAnswerConflicts({
		priorAnswers: args.priorAnswers,
		question: args.question,
		answer: args.text,
		citations: args.citations,
	});

	const healths = args.citations.map(citationLinkHealth);

	return {
		answerFingerprint,
		fingerprintVersion: ANSWER_FINGERPRINT_VERSION,
		conflictDetected: conflicts.length > 0,
		conflicts,
		lastVerified: args.lastVerified,
		sourceLinkHealth:
			healths.length > 0
				? summarizeSourceLinkHealth(healths)
				: emptySourceLinkHealthSnapshot(),
	};
};
