export const isRecord = (value) =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value) =>
	typeof value === "string" && value.length > 0;

const isPositiveInt = (value) =>
	typeof value === "number" && Number.isInteger(value) && value > 0;

const isStringArray = (value) =>
	Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString);

export const validateConfig = (value, issues, label) => {
	if (!isRecord(value)) {
		issues.push(`${label}: expected an object`);
		return;
	}
	if (value.version !== 1) issues.push(`${label}.version: expected 1`);
	if (!isNonEmptyString(value.goldenDir)) {
		issues.push(`${label}.goldenDir: expected a non-empty string`);
	}
	if (!isPositiveInt(value.minCitations)) {
		issues.push(`${label}.minCitations: expected a positive integer`);
	}
	if (!isStringArray(value.languages)) {
		issues.push(`${label}.languages: expected a non-empty array of codes`);
	} else if (new Set(value.languages).size !== value.languages.length) {
		issues.push(`${label}.languages: duplicate language code`);
	}
	if (!isStringArray(value.refusalMarkers)) {
		issues.push(`${label}.refusalMarkers: expected a non-empty array`);
	}
};

export const validateGoldenSet = (value, config, issues, label) => {
	if (!isRecord(value)) {
		issues.push(`${label}: expected an object`);
		return;
	}
	if (value.version !== 1) issues.push(`${label}.version: expected 1`);
	if (!isNonEmptyString(value.language)) {
		issues.push(`${label}.language: expected a non-empty language code`);
	} else if (
		isRecord(config) &&
		Array.isArray(config.languages) &&
		!config.languages.includes(value.language)
	) {
		issues.push(`${label}.language: "${value.language}" is not in config`);
	}
	if (!Array.isArray(value.cases)) {
		issues.push(`${label}.cases: expected an array`);
		return;
	}
	if (value.cases.length === 0) {
		issues.push(`${label}.cases: at least one case is required`);
		return;
	}
	const seen = new Set();
	for (const [index, entry] of value.cases.entries()) {
		const at = `${label}.cases[${index}]`;
		if (!isRecord(entry)) {
			issues.push(`${at}: expected an object`);
			continue;
		}
		if (!isNonEmptyString(entry.id)) {
			issues.push(`${at}.id: expected a non-empty string`);
		} else if (seen.has(entry.id)) {
			issues.push(`${at}.id: duplicate "${entry.id}"`);
		} else {
			seen.add(entry.id);
		}
		if (!isNonEmptyString(entry.question)) {
			issues.push(`${at}.question: expected a non-empty string`);
		}
		if (entry.expect !== "grounded" && entry.expect !== "refusal") {
			issues.push(`${at}.expect: expected "grounded" or "refusal"`);
		}
		if (entry.minCitations !== undefined) {
			if (!isPositiveInt(entry.minCitations)) {
				issues.push(`${at}.minCitations: expected a positive integer`);
			} else if (entry.expect === "refusal") {
				issues.push(`${at}.minCitations: not allowed for a refusal case`);
			}
		}
	}
};

export const validateRun = (value, issues, label) => {
	if (!isRecord(value)) {
		issues.push(`${label}: expected an object`);
		return;
	}
	if (value.version !== 1) issues.push(`${label}.version: expected 1`);
	if (!Array.isArray(value.cases)) {
		issues.push(`${label}.cases: expected an array`);
		return;
	}
	if (value.cases.length === 0) {
		issues.push(`${label}.cases: at least one case is required`);
		return;
	}
	const seen = new Set();
	for (const [index, entry] of value.cases.entries()) {
		const at = `${label}.cases[${index}]`;
		if (!isRecord(entry)) {
			issues.push(`${at}: expected an object`);
			continue;
		}
		if (!isNonEmptyString(entry.id)) {
			issues.push(`${at}.id: expected a non-empty string`);
		} else if (seen.has(entry.id)) {
			issues.push(`${at}.id: duplicate "${entry.id}"`);
		} else {
			seen.add(entry.id);
		}
		if (typeof entry.answer !== "string") {
			issues.push(`${at}.answer: expected a string`);
		}
		if (!isNonEmptyString(entry.language)) {
			issues.push(`${at}.language: expected a non-empty string`);
		}
		if (!Array.isArray(entry.citations)) {
			issues.push(`${at}.citations: expected an array`);
		} else {
			entry.citations.forEach((citation, citationIndex) => {
				if (!isRecord(citation) || !isNonEmptyString(citation.id)) {
					issues.push(
						`${at}.citations[${citationIndex}]: expected an object with a non-empty id`,
					);
				}
			});
		}
		if (entry.refused !== undefined && typeof entry.refused !== "boolean") {
			issues.push(`${at}.refused: expected a boolean`);
		}
	}
};
