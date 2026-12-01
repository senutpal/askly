import { readFileSync } from "node:fs";

export const readJson = (file, label) => {
	let contents;
	try {
		contents = readFileSync(file, "utf8");
	} catch (error) {
		throw new Error(`Cannot read ${label} ${file}: ${error.message}`);
	}
	try {
		return JSON.parse(contents);
	} catch (error) {
		throw new Error(`Invalid JSON in ${label} ${file}: ${error.message}`);
	}
};
