import { appError, ErrorCodes } from "./errors";
import { tokenize } from "./ruleCardMatching";
import {
	RULE_CARD_ACTION_TYPES,
	RULE_CARD_ANSWER_MAX,
	RULE_CARD_DEPARTMENT_MAX,
	RULE_CARD_KEY_MAX,
	RULE_CARD_KEY_PATTERN,
	RULE_CARD_LIST_MAX,
	RULE_CARD_PRIORITY_MAX,
	RULE_CARD_TEXT_MAX,
	RULE_CARD_TITLE_MAX,
	type RuleCardAction,
	type RuleCardMatching,
	type RuleCardProvenance,
	type RuleCardVersion,
} from "./ruleCardValidators";

const badRequest = (message: string): never => {
	throw appError(ErrorCodes.BAD_REQUEST, message);
};

export function assertValidCardKey(cardKey: string): string {
	const trimmed = cardKey.trim();
	if (trimmed.length === 0) badRequest("cardKey is required");
	if (trimmed.length > RULE_CARD_KEY_MAX) {
		badRequest(`cardKey must be at most ${RULE_CARD_KEY_MAX} characters`);
	}
	if (!RULE_CARD_KEY_PATTERN.test(trimmed)) {
		badRequest(
			"cardKey must be lowercase letters, numbers, and single hyphens",
		);
	}
	return trimmed;
}

export function assertNonEmpty(
	value: string,
	field: string,
	max: number,
): string {
	const trimmed = value.trim();
	if (trimmed.length === 0) badRequest(`${field} is required`);
	if (trimmed.length > max) badRequest(`${field} is too long`);
	return trimmed;
}

export function assertValidDepartment(
	department: string | null | undefined,
): string | undefined {
	if (department === null || department === undefined) return undefined;
	const trimmed = department.trim();
	if (trimmed.length === 0) return undefined;
	if (trimmed.length > RULE_CARD_DEPARTMENT_MAX) {
		badRequest("department is too long");
	}
	return trimmed;
}

export function assertValidPriority(priority: number): number {
	if (!Number.isFinite(priority) || !Number.isInteger(priority)) {
		badRequest("priority must be an integer");
	}
	if (Math.abs(priority) > RULE_CARD_PRIORITY_MAX) {
		badRequest(`priority must be within ±${RULE_CARD_PRIORITY_MAX}`);
	}
	return priority;
}

function normalizeStringList(
	values: string[],
	field: string,
	maxEntries: number,
	maxLength: number,
): string[] {
	if (!Array.isArray(values)) badRequest(`${field} must be an array`);
	if (values.length > maxEntries) {
		badRequest(`${field} must have at most ${maxEntries} entries`);
	}
	const out: string[] = [];
	const seen = new Set<string>();
	for (const value of values) {
		if (typeof value !== "string")
			badRequest(`${field} entries must be strings`);
		const trimmed = value.trim();
		if (trimmed.length === 0) badRequest(`${field} entries cannot be empty`);
		if (trimmed.length > maxLength) badRequest(`${field} entry is too long`);
		if (seen.has(trimmed)) continue;
		seen.add(trimmed);
		out.push(trimmed);
	}
	return out;
}

export function assertValidMatching(
	matching: RuleCardMatching,
): RuleCardMatching {
	const phrases = normalizeStringList(
		matching.phrases,
		"matching.phrases",
		RULE_CARD_LIST_MAX,
		RULE_CARD_TEXT_MAX,
	);
	const keywordsAll = normalizeStringList(
		matching.keywordsAll,
		"matching.keywordsAll",
		RULE_CARD_LIST_MAX,
		RULE_CARD_TEXT_MAX,
	);
	const keywordsNone = normalizeStringList(
		matching.keywordsNone,
		"matching.keywordsNone",
		RULE_CARD_LIST_MAX,
		RULE_CARD_TEXT_MAX,
	);
	if (phrases.length === 0 && keywordsAll.length === 0) {
		badRequest("matching requires at least one phrase or keywordAll entry");
	}
	for (const keyword of keywordsAll) {
		if (tokenize(keyword).length === 0) {
			badRequest("matching.keywordsAll entries require at least one token");
		}
	}
	const inclusions = new Set(keywordsAll.flatMap((value) => tokenize(value)));
	for (const keyword of keywordsNone) {
		const keywordTokens = tokenize(keyword);
		if (
			phrases.length === 0 &&
			keywordTokens.length > 0 &&
			keywordTokens.every((token) => inclusions.has(token))
		) {
			badRequest("matching.keywordsNone cannot exclude a required match term");
		}
	}
	return { phrases, keywordsAll, keywordsNone };
}

export function assertValidAction(action: RuleCardAction): RuleCardAction {
	if (action.type === "answer") {
		return {
			type: "answer",
			answer: assertNonEmpty(
				action.answer,
				"action.answer",
				RULE_CARD_ANSWER_MAX,
			),
			...(action.citations === undefined
				? {}
				: { citations: action.citations }),
		};
	}
	if (action.type === "escalate") {
		const reason =
			action.reason === undefined
				? undefined
				: assertNonEmpty(action.reason, "action.reason", RULE_CARD_TEXT_MAX);
		const department = assertValidDepartment(action.department);
		return {
			type: "escalate",
			...(reason === undefined ? {} : { reason }),
			...(department === undefined ? {} : { department }),
		};
	}
	return badRequest(
		`action.type must be one of ${RULE_CARD_ACTION_TYPES.join(", ")}`,
	);
}

export function assertValidProvenance(
	provenance: RuleCardProvenance | undefined,
): RuleCardProvenance | undefined {
	if (provenance === undefined) return undefined;
	const out: RuleCardProvenance = {};
	for (const key of [
		"source",
		"sourceUrl",
		"sourceEntryId",
		"sourceContentHash",
		"sourceTitle",
		"note",
	] as const) {
		const value = provenance[key];
		if (value === undefined) continue;
		if (typeof value !== "string")
			badRequest(`provenance.${key} must be a string`);
		const trimmed = value.trim();
		if (trimmed.length === 0) badRequest(`provenance.${key} cannot be empty`);
		if (trimmed.length > RULE_CARD_TEXT_MAX)
			badRequest(`provenance.${key} is too long`);
		out[key] = trimmed;
	}
	return Object.keys(out).length === 0 ? undefined : out;
}

export type RuleCardContent = {
	title: string;
	matching: RuleCardMatching;
	action: RuleCardAction;
	priority: number;
	department?: string;
	provenance?: RuleCardProvenance;
};

export function ruleCardContentEquals(
	a: RuleCardContent,
	b: RuleCardContent,
): boolean {
	return (
		JSON.stringify(normalizeContent(a)) === JSON.stringify(normalizeContent(b))
	);
}

function normalizeContent(content: RuleCardContent): RuleCardContent {
	const department = assertValidDepartment(content.department);
	return {
		title: content.title.trim(),
		matching: {
			phrases: [...content.matching.phrases],
			keywordsAll: [...content.matching.keywordsAll],
			keywordsNone: [...content.matching.keywordsNone],
		},
		action: content.action,
		priority: content.priority,
		...(department === undefined ? {} : { department }),
		...(content.provenance === undefined
			? {}
			: { provenance: content.provenance }),
	};
}

export function versionContent(version: RuleCardVersion): RuleCardContent {
	return {
		title: version.title,
		matching: version.matching,
		action: version.action,
		priority: version.priority,
		...(version.department === undefined
			? {}
			: { department: version.department }),
		...(version.provenance === undefined
			? {}
			: { provenance: version.provenance }),
	};
}

export function assertValidTitle(title: string): string {
	return assertNonEmpty(title, "title", RULE_CARD_TITLE_MAX);
}
