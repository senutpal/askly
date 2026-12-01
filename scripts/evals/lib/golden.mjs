import { readdirSync } from "node:fs";
import { join } from "node:path";

export const goldenFiles = (dir, issues) => {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch (error) {
		issues.push(`Cannot read golden-set directory ${dir}: ${error.message}`);
		return [];
	}
	const files = entries
		.filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
		.map((entry) => join(dir, entry.name))
		.sort();
	if (files.length === 0) {
		issues.push(`No golden-set JSON files found in ${dir}`);
	}
	return files;
};
