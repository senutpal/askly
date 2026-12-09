import { parseInline } from "./inline";
import type { TableBlock } from "./types";

const dividerPattern = /^:?-{3,}:?$/;

export const splitTableRow = (line: string): string[] => {
	const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
	const cells: string[] = [];
	let buffer = "";
	for (let index = 0; index < trimmed.length; index += 1) {
		const char = trimmed[index];
		if (char === "\\" && trimmed[index + 1] === "|") {
			buffer += "|";
			index += 1;
		} else if (char === "|") {
			cells.push(buffer.trim());
			buffer = "";
		} else {
			buffer += char;
		}
	}
	cells.push(buffer.trim());
	return cells;
};

export const isTableStart = (lines: string[], index: number): boolean => {
	const line = lines[index] ?? "";
	const next = lines[index + 1] ?? "";
	if (!line.includes("|") || !next.includes("|")) return false;
	const cells = splitTableRow(next);
	return cells.length > 0 && cells.every((cell) => dividerPattern.test(cell));
};

export const parseTable = (lines: string[], start: number) => {
	const head = splitTableRow(lines[start] ?? "").map(parseInline);
	const rows: TableBlock["rows"] = [];
	let index = start + 2;
	while (index < lines.length) {
		const line = lines[index] ?? "";
		if (line.trim() === "" || !line.includes("|")) break;
		rows.push(splitTableRow(line).map(parseInline));
		index += 1;
	}
	const block: TableBlock = { type: "table", head, rows };
	return { block, next: index };
};
