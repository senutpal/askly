export const FAQ_GAP_QUESTION_MAX_LENGTH = 500;
export const FAQ_GAP_SCAN_LIMIT = 200;
export const FAQ_GAP_TOP_ITEMS = 10;
export const FAQ_DIGEST_SCRUB_BATCH = 25;
export const UNANSWERED_CONTRIBUTOR_LIMIT = 50;
export const UNANSWERED_ERASE_BATCH = 100;

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

const GREETING_PATTERN =
	/^(hi|hello|hey|thanks|thank you|ok|okay|bye|good morning|good afternoon|good evening)$/;

export const normalizeQuestion = (question: string) =>
	question
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\s]/gu, " ")
		.replace(/\s+/g, " ")
		.trim();

export const isSupportQuestion = (question: string) => {
	const normalized = normalizeQuestion(question);
	return normalized.length >= 3 && !GREETING_PATTERN.test(normalized);
};

export const startOfWeek = (timestamp: number) => {
	const date = new Date(timestamp);
	const daysSinceMonday = (date.getUTCDay() + 6) % 7;
	const startOfDay = Date.UTC(
		date.getUTCFullYear(),
		date.getUTCMonth(),
		date.getUTCDate(),
	);
	return startOfDay - daysSinceMonday * DAY_MS;
};

export const previousWeekRange = (timestamp: number) => {
	const periodEnd = startOfWeek(timestamp);
	return { periodStart: periodEnd - WEEK_MS, periodEnd };
};
