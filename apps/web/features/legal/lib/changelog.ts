import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export type ChangelogBlock =
	| { kind: "heading"; level: number; text: string }
	| { kind: "list"; ordered: boolean; items: string[] }
	| { kind: "paragraph"; text: string };

const HEADING = /^(#{1,6})\s+(.+)$/;
const LIST_ITEM = /^([-*]|\d+\.)\s+(.+)$/;
const CHANGELOG_PATHS = [
	"../../CHANGELOG.md",
	"../CHANGELOG.md",
	"CHANGELOG.md",
] as const;

export const readChangelog = (): string | null => {
	for (const candidate of CHANGELOG_PATHS) {
		const path = resolve(process.cwd(), candidate);
		if (existsSync(path)) {
			return readFileSync(path, "utf8");
		}
	}
	return null;
};

export const parseChangelog = (markdown: string): ChangelogBlock[] => {
	const blocks: ChangelogBlock[] = [];
	let paragraph: string[] = [];
	let list: { ordered: boolean; items: string[] } | null = null;

	const flushParagraph = () => {
		if (paragraph.length > 0) {
			blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
			paragraph = [];
		}
	};

	const flushList = () => {
		if (list) {
			blocks.push({ kind: "list", ordered: list.ordered, items: list.items });
			list = null;
		}
	};

	const flush = () => {
		flushParagraph();
		flushList();
	};

	for (const raw of markdown.split(/\r?\n/)) {
		const line = raw.trimEnd();
		if (!line.trim()) {
			flush();
			continue;
		}

		const heading = HEADING.exec(line);
		if (heading) {
			flush();
			blocks.push({
				kind: "heading",
				level: (heading[1] ?? "").length,
				text: (heading[2] ?? "").trim(),
			});
			continue;
		}

		const item = LIST_ITEM.exec(line);
		if (item) {
			flushParagraph();
			const ordered = /\d/.test(item[1] ?? "");
			if (list && list.ordered !== ordered) {
				flushList();
			}
			if (!list) {
				list = { ordered, items: [] };
			}
			list.items.push((item[2] ?? "").trim());
			continue;
		}

		if (list && /^\s+/.test(raw)) {
			const last = list.items.length - 1;
			const previous = list.items[last];
			if (previous !== undefined) {
				list.items[last] = `${previous} ${line.trim()}`;
			}
			continue;
		}

		flushList();
		paragraph.push(line.trim());
	}

	flush();
	return blocks;
};
