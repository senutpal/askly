export const ANSWER_FINGERPRINT_VERSION = 1;

export type FingerprintCitation = {
	id?: string;
	title?: string;
	snippet?: string;
	page?: string;
	url?: string;
	sourceEntryId?: string;
	sourceContentHash?: string;
};

export const normalizeAnswerText = (text: string): string =>
	text.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

const normalizeSnippet = (text: string | undefined): string =>
	text ? normalizeAnswerText(text) : "";

const normalizeTitle = (text: string | undefined): string =>
	text ? normalizeAnswerText(text) : "";

const normalizeUrlIdentity = (raw: string): string => {
	const trimmed = raw.trim();
	try {
		const parsed = new URL(trimmed);
		return `${parsed.protocol}//${parsed.host}${parsed.pathname}${parsed.search}`;
	} catch {
		return trimmed;
	}
};

export const sourceIdentityOf = (citation: FingerprintCitation): string => {
	if (citation.sourceEntryId) return `entry:${citation.sourceEntryId}`;
	if (citation.url) return `url:${normalizeUrlIdentity(citation.url)}`;
	if (citation.title) return `title:${normalizeTitle(citation.title)}`;
	if (citation.id) return `id:${citation.id}`;
	return "unknown";
};

const canonicalCitation = (citation: FingerprintCitation): string =>
	JSON.stringify([
		sourceIdentityOf(citation),
		normalizeSnippet(citation.snippet),
		citation.page ?? null,
		citation.sourceContentHash ?? null,
	]);

export const buildFingerprintPayload = (
	text: string,
	citations: FingerprintCitation[],
): string => {
	const keys = citations.map(canonicalCitation).sort();
	return [
		`v${ANSWER_FINGERPRINT_VERSION}`,
		normalizeAnswerText(text),
		...keys,
	].join("\n");
};

export const sha256Hex = async (input: string): Promise<string> => {
	const data = new TextEncoder().encode(input);
	const digest = await crypto.subtle.digest("SHA-256", data);
	return [...new Uint8Array(digest)]
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
};

export const computeAnswerFingerprint = async (
	text: string,
	citations: FingerprintCitation[],
): Promise<string> => await sha256Hex(buildFingerprintPayload(text, citations));
