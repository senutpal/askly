import { parseInline, plainText, slugify } from "./inline";
import { bulletPattern, parseList } from "./lists";
import { isTableStart, parseTable } from "./tables";
import type {
	Block,
	CalloutTone,
	ParsedDocument,
	QuoteBlock,
	TocEntry,
} from "./types";

const headingPattern = /^(#{1,6})\s+(.*)$/;
const fencePattern = /^(```|~~~)(.*)$/;
const slotPattern = /^<!--\s*slot:\s*([a-z0-9-]+)\s*-->\s*$/;
const calloutPattern = /^\[!([A-Za-z]+)\]\s*(.*)$/;
const dividerPattern = /^(-{3,}|\*{3,}|_{3,})$/;

interface ParseContext {
	ids: Map<string, number>;
	headings: TocEntry[];
}

const uniqueId = (value: string, ids: Map<string, number>) => {
	const count = ids.get(value) ?? 0;
	ids.set(value, count + 1);
	return count === 0 ? value : `${value}-${count + 1}`;
};

const startsBlock = (lines: string[], index: number): boolean => {
	const line = lines[index] ?? "";
	if (line.trim() === "") return true;
	if (slotPattern.test(line.trim())) return true;
	if (fencePattern.test(line.trimStart())) return true;
	if (headingPattern.test(line)) return true;
	if (dividerPattern.test(line.trim())) return true;
	if (line.trimStart().startsWith(">")) return true;
	if (bulletPattern.test(line)) return true;
	return isTableStart(lines, index);
};

const toneFromLabel = (label: string): CalloutTone => {
	const normalized = label.toLowerCase();
	if (normalized.includes("tip")) return "tip";
	if (normalized.includes("warn") || normalized.includes("caution")) {
		return "warning";
	}
	if (normalized.includes("important")) return "important";
	return "note";
};

const parseQuote = (lines: string[], start: number) => {
	const quoteLines: string[] = [];
	let index = start;
	while (index < lines.length) {
		const line = lines[index] ?? "";
		if (line.trimStart().startsWith(">")) {
			quoteLines.push(line.replace(/^\s*>\s?/, ""));
			index += 1;
			continue;
		}
		if (
			line.trim() === "" &&
			(lines[index + 1] ?? "").trimStart().startsWith(">")
		) {
			quoteLines.push("");
			index += 1;
			continue;
		}
		break;
	}

	const quote: QuoteBlock = { type: "quote", tone: "quote", blocks: [] };
	const first = quoteLines[0] ?? "";
	const marker = calloutPattern.exec(first);
	if (marker) {
		quote.tone = toneFromLabel(marker[1] ?? "");
		const title = (marker[2] ?? "").trim();
		if (title.length > 0) quote.title = title;
		quoteLines.shift();
	}
	if (quoteLines.length > 0) {
		quote.blocks = parseLines(quoteLines, {
			ids: new Map(),
			headings: [],
		});
	}
	return { block: quote, next: index };
};

const parseFence = (lines: string[], start: number) => {
	const opening = lines[start] ?? "";
	const match = fencePattern.exec(opening.trimStart());
	const marker = match?.[1] ?? "```";
	const info = (match?.[2] ?? "").trim();
	const body: string[] = [];
	let index = start + 1;
	while (index < lines.length) {
		const line = lines[index] ?? "";
		if (line.trimStart().startsWith(marker)) {
			index += 1;
			break;
		}
		body.push(line);
		index += 1;
	}
	const [language = "", ...meta] = info.split(/\s+/);
	const filename = meta.join(" ").trim();
	return {
		block: {
			type: "code" as const,
			language: language.length > 0 ? language : "text",
			...(filename.length > 0 ? { filename } : {}),
			code: body.join("\n"),
		},
		next: index,
	};
};

const parseHeading = (line: string, context: ParseContext) => {
	const match = headingPattern.exec(line);
	const level = match?.[1]?.length ?? 1;
	const raw = (match?.[2] ?? "").replace(/\s+#+\s*$/, "").trim();
	const children = parseInline(raw);
	const title = plainText(children);
	const id = uniqueId(slugify(title), context.ids);
	context.headings.push({ level, id, title });
	return { type: "heading" as const, level, id, children };
};

export function parseLines(lines: string[], context: ParseContext): Block[] {
	const blocks: Block[] = [];
	let index = 0;

	while (index < lines.length) {
		const line = lines[index] ?? "";
		if (line.trim() === "") {
			index += 1;
			continue;
		}
		const slot = slotPattern.exec(line.trim());
		if (slot) {
			blocks.push({ type: "slot", name: slot[1] ?? "" });
			index += 1;
			continue;
		}
		if (fencePattern.test(line.trimStart())) {
			const parsed = parseFence(lines, index);
			blocks.push(parsed.block);
			index = parsed.next;
			continue;
		}
		if (headingPattern.test(line)) {
			blocks.push(parseHeading(line, context));
			index += 1;
			continue;
		}
		if (dividerPattern.test(line.trim())) {
			blocks.push({ type: "divider" });
			index += 1;
			continue;
		}
		if (line.trimStart().startsWith(">")) {
			const parsed = parseQuote(lines, index);
			blocks.push(parsed.block);
			index = parsed.next;
			continue;
		}
		if (isTableStart(lines, index)) {
			const parsed = parseTable(lines, index);
			blocks.push(parsed.block);
			index = parsed.next;
			continue;
		}
		if (bulletPattern.test(line)) {
			const parsed = parseList(lines, index);
			blocks.push(parsed.block);
			index = parsed.next;
			continue;
		}

		const paragraph: string[] = [];
		while (index < lines.length && !startsBlock(lines, index)) {
			paragraph.push((lines[index] ?? "").trim());
			index += 1;
		}
		if (paragraph.length > 0) {
			blocks.push({
				type: "paragraph",
				children: parseInline(paragraph.join(" ")),
			});
		}
	}

	return blocks;
}

export const parseMarkdown = (source: string): ParsedDocument => {
	const lines = source.replace(/\r\n?/g, "\n").split("\n");
	const context: ParseContext = { ids: new Map(), headings: [] };
	const blocks = parseLines(lines, context);
	return { blocks, headings: context.headings };
};
