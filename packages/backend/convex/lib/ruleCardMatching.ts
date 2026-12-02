import type {
	RuleCardCitation,
	RuleCardMatch,
	RuleCardMatching,
	RuleCardStatus,
	RuleCardVersion,
} from "./ruleCardValidators";

export type RuleCardMatchQuery = {
	question: string;
	department?: string | null;
};

const WORD_SPLIT = /[^\p{L}\p{N}]+/u;

export function normalizeText(value: string): string {
	return value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

export function tokenize(value: string): string[] {
	const normalized = normalizeText(value);
	if (normalized.length === 0) return [];
	return normalized.split(WORD_SPLIT).filter((token) => token.length > 0);
}

function normalizePhrase(value: string): string {
	return normalizeText(value);
}

function normalizeKeyword(value: string): string {
	return normalizeText(value);
}

export function effectivePublishedVersion(
	versions: RuleCardVersion[],
): RuleCardVersion | null {
	const ordered = [...versions].sort(
		(a, b) => a.versionNumber - b.versionNumber,
	);
	if (ordered.length === 0) return null;
	let best: RuleCardVersion | null = null;
	let latestArchived: RuleCardVersion | null = null;
	for (const version of ordered) {
		if (version.status === "archived") latestArchived = version;
		if (version.status !== "published") continue;
		if (best === null || version.versionNumber > best.versionNumber) {
			best = version;
		}
	}
	if (
		latestArchived &&
		(best === null || latestArchived.versionNumber > best.versionNumber)
	) {
		return null;
	}
	return best;
}

export function cardStatus(versions: RuleCardVersion[]): RuleCardStatus {
	const ordered = [...versions].sort(
		(a, b) => a.versionNumber - b.versionNumber,
	);
	const latest = ordered.at(-1);
	if (!latest) return "draft";
	return latest.status;
}

function matchAgainst(
	matching: RuleCardMatching,
	normalizedQuestion: string,
	questionTokens: Set<string>,
): { matched: boolean; matchScore: number; matchedBy: string[] } {
	const matchedBy: string[] = [];
	let matchScore = 0;

	for (const keyword of matching.keywordsNone) {
		const keywordTokens = tokenize(keyword);
		if (
			keywordTokens.length > 0 &&
			keywordTokens.every((token) => questionTokens.has(token))
		) {
			return { matched: false, matchScore: 0, matchedBy: [] };
		}
	}

	const noInclusions =
		matching.phrases.length + matching.keywordsAll.length === 0;

	let phraseHit = false;
	for (const phrase of matching.phrases) {
		const normalized = normalizePhrase(phrase);
		if (normalized.length === 0) continue;
		if (normalizedQuestion.includes(normalized)) {
			phraseHit = true;
			matchedBy.push(`phrase:${normalized}`);
			matchScore += normalized.length;
		}
	}

	let keywordsHit = false;
	if (matching.keywordsAll.length > 0) {
		keywordsHit = matching.keywordsAll.every((keyword) => {
			const keywordTokens = tokenize(keyword);
			return (
				keywordTokens.length > 0 &&
				keywordTokens.every((token) => questionTokens.has(token))
			);
		});
		if (keywordsHit) {
			for (const keyword of matching.keywordsAll) {
				matchedBy.push(`keyword:${normalizeKeyword(keyword)}`);
			}
			matchScore += matching.keywordsAll.join(" ").length;
		}
	}

	if (noInclusions) return { matched: false, matchScore: 0, matchedBy: [] };
	const matched = phraseHit || keywordsHit;
	return { matched, matchScore, matchedBy: matched ? matchedBy : [] };
}

function versionToMatch(
	version: RuleCardVersion,
	matchScore: number,
	matchedBy: string[],
): RuleCardMatch {
	const snippet =
		version.action.type === "answer"
			? version.action.answer.slice(0, 240)
			: (version.action.reason ?? version.title).slice(0, 240);
	const citation: RuleCardCitation = {
		id: version._id,
		title: version.title,
		snippet,
		sourceEntryId: version.ruleCardId,
		sourceLastVerified: version.publishedAt ?? version.createdAt,
	};
	return {
		ruleCardId: version.ruleCardId,
		cardKey: version.cardKey,
		versionId: version._id,
		versionNumber: version.versionNumber,
		title: version.title,
		priority: version.priority,
		...(version.department === undefined
			? {}
			: { department: version.department }),
		action: version.action,
		matchScore,
		matchedBy,
		citation,
		...(version.provenance === undefined
			? {}
			: { provenance: version.provenance }),
	};
}

export function matchRuleCards(
	versionsByCard: Map<string, RuleCardVersion[]>,
	query: RuleCardMatchQuery,
	limit = 100,
): RuleCardMatch[] {
	const normalizedQuestion = normalizeText(query.question);
	if (normalizedQuestion.length === 0) return [];
	const questionTokens = new Set(tokenize(query.question));
	const requestedDepartment =
		typeof query.department === "string" && query.department.trim().length > 0
			? normalizeText(query.department)
			: null;

	const matches: { match: RuleCardMatch; departmentSpecific: boolean }[] = [];

	for (const versions of versionsByCard.values()) {
		const published = effectivePublishedVersion(versions);
		if (!published) continue;
		const ruleDepartment =
			published.department === undefined
				? null
				: normalizeText(published.department);
		const departmentSpecific = ruleDepartment !== null;
		if (departmentSpecific && ruleDepartment !== requestedDepartment) continue;

		const outcome = matchAgainst(
			published.matching,
			normalizedQuestion,
			questionTokens,
		);
		if (!outcome.matched) continue;

		matches.push({
			match: versionToMatch(published, outcome.matchScore, outcome.matchedBy),
			departmentSpecific,
		});
	}

	matches.sort((a, b) => {
		if (a.departmentSpecific !== b.departmentSpecific) {
			return a.departmentSpecific ? -1 : 1;
		}
		if (a.match.priority !== b.match.priority) {
			return b.match.priority - a.match.priority;
		}
		if (a.match.matchScore !== b.match.matchScore) {
			return b.match.matchScore - a.match.matchScore;
		}
		return a.match.cardKey < b.match.cardKey
			? -1
			: a.match.cardKey > b.match.cardKey
				? 1
				: 0;
	});

	return matches.slice(0, limit).map((entry) => entry.match);
}
