import { readJson } from "./json.mjs";
import { isRecord, validateConfig, validateGoldenSet } from "./validate.mjs";

const isNonEmptyId = (value) => typeof value === "string" && value.length > 0;

export const loadConfig = (file, issues) => {
	let value;
	try {
		value = readJson(file, "eval config");
	} catch (error) {
		issues.push(error.message);
		return null;
	}
	validateConfig(value, issues, "config");
	return value;
};

export const loadGoldenSets = (files, config, issues) => {
	const sets = [];
	const ids = new Set();
	for (const file of files) {
		let value;
		try {
			value = readJson(file, "golden set");
		} catch (error) {
			issues.push(error.message);
			continue;
		}
		validateGoldenSet(value, config, issues, file);
		if (!isRecord(value) || !Array.isArray(value.cases)) continue;
		for (const entry of value.cases) {
			if (!isRecord(entry) || !isNonEmptyId(entry.id)) continue;
			if (ids.has(entry.id)) {
				issues.push(`${file}: duplicate case id "${entry.id}" across sets`);
			}
			ids.add(entry.id);
		}
		sets.push({ file, language: value.language, cases: value.cases });
	}
	return sets;
};
