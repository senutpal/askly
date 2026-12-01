const SCRIPT_RANGES = {
	hi: [0x0900, 0x097f],
	mr: [0x0900, 0x097f],
	bn: [0x0980, 0x09ff],
	pa: [0x0a00, 0x0a7f],
	gu: [0x0a80, 0x0aff],
	or: [0x0b00, 0x0b7f],
	ta: [0x0b80, 0x0bff],
	te: [0x0c00, 0x0c7f],
	kn: [0x0c80, 0x0cff],
	ml: [0x0d00, 0x0d7f],
};

const hasScript = (text, language) => {
	const range = SCRIPT_RANGES[language];
	if (!range) return true;
	for (const char of text) {
		const code = char.codePointAt(0);
		if (code !== undefined && code >= range[0] && code <= range[1]) {
			return true;
		}
	}
	return false;
};

export const evaluateCase = (goldenCase, observed, config, language) => {
	const answer = observed.answer;
	const citations = observed.citations;
	const markers = config.refusalMarkers;
	const lowered = answer.toLowerCase();
	const markerRefusal = markers.some((marker) =>
		lowered.includes(marker.toLowerCase()),
	);
	const refused =
		observed.refused === true
			? true
			: observed.refused === false
				? false
				: markerRefusal;

	const isRefusal = goldenCase.expect === "refusal";
	const minimum = isRefusal
		? 0
		: Math.max(config.minCitations, goldenCase.minCitations ?? 0);
	const citationOk = isRefusal
		? citations.length === 0
		: citations.length >= minimum;
	const citationDetail = isRefusal
		? `expected 0 citations, got ${citations.length}`
		: `expected at least ${minimum}, got ${citations.length}`;

	const reported = observed.language;
	const scriptOk = hasScript(answer, language);
	const languageOk = reported === language && scriptOk;
	const languageDetail =
		reported !== language
			? `expected ${language}, got ${reported}`
			: scriptOk
				? language
				: `answer is not written in ${language}`;

	const checks = {
		citations: { ok: citationOk, detail: citationDetail },
		refusal: {
			ok: isRefusal ? refused : !refused,
			detail: isRefusal
				? refused
					? "refusal present"
					: "no refusal marker"
				: refused
					? "unexpected refusal"
					: "answer is grounded",
		},
		language: { ok: languageOk, detail: languageDetail },
	};
	return {
		id: goldenCase.id,
		language,
		ok: Object.values(checks).every((check) => check.ok),
		checks,
	};
};

export const missingCase = (id, language) => ({
	id,
	language,
	ok: false,
	checks: {
		citations: { ok: false, detail: "missing answer" },
		refusal: { ok: false, detail: "missing answer" },
		language: { ok: false, detail: "missing answer" },
	},
});
