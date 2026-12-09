import type { Block, ParsedDocument, TocEntry } from "./types";

const nextLevel = (level: number, previous: number): number =>
	Math.min(6, Math.max(2, Math.min(level, previous + 1)));

export const normalizeHeadingBlocks = (blocks: Block[]): Block[] => {
	let previous = 1;
	return blocks.map((block) => {
		if (block.type !== "heading") return block;
		const level = nextLevel(block.level, previous);
		previous = level;
		return { ...block, level };
	});
};

export const normalizeDocumentHeadings = (
	blocks: Block[],
	headings: TocEntry[],
): ParsedDocument => {
	let previous = 1;
	const levels = new Map<string, number>();
	const normalized = blocks.map((block) => {
		if (block.type !== "heading") return block;
		const level = nextLevel(block.level, previous);
		previous = level;
		levels.set(block.id, level);
		return { ...block, level };
	});

	return {
		blocks: normalized,
		headings: headings.map((heading) => ({
			...heading,
			level: levels.get(heading.id) ?? heading.level,
		})),
	};
};
