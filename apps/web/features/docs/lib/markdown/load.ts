import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, posix } from "node:path";
import { parseMarkdown } from "./blocks";
import { normalizeDocumentHeadings } from "./headings";
import type { ParsedDocument } from "./types";

export interface DocSource {
	path: string;
	demote?: number;
}

const rootCandidates = [
	join(process.cwd(), "..", ".."),
	join(process.cwd(), ".."),
	process.cwd(),
];

const repositoryRoot =
	rootCandidates.find((candidate) => existsSync(join(candidate, "docs"))) ??
	process.cwd();

const linkPattern = /\]\(([^)\s]+)\)/g;

const resolveRelativeLinks = (source: string, directory: string): string => {
	if (directory === "." || directory === "") return source;
	let inFence = false;
	return source
		.split("\n")
		.map((line) => {
			if (/^(```|~~~)/.test(line.trimStart())) {
				inFence = !inFence;
				return line;
			}
			if (inFence) return line;
			return line.replace(linkPattern, (match, target: string) => {
				if (/^(https?:|mailto:|#|\/)/.test(target)) return match;
				const [path = "", hash] = target.split("#");
				if (path.length === 0) return match;
				const resolved = posix.normalize(posix.join(directory, path));
				return `](${resolved}${hash ? `#${hash}` : ""})`;
			});
		})
		.join("\n");
};

const demoteHeadings = (source: string, levels: number): string => {
	if (levels <= 0) return source;
	let inFence = false;
	return source
		.split("\n")
		.map((line) => {
			if (/^(```|~~~)/.test(line.trimStart())) {
				inFence = !inFence;
				return line;
			}
			if (inFence) return line;
			const match = /^(#{1,6})\s+/.exec(line);
			if (!match) return line;
			const current = match[1]?.length ?? 1;
			const level = Math.min(6, current + levels);
			return `${"#".repeat(level)}${line.slice(current)}`;
		})
		.join("\n");
};

const readSource = (source: DocSource): string => {
	const contents = readFileSync(join(repositoryRoot, source.path), "utf8");
	const directory = normalize(dirname(source.path));
	const withLinks = resolveRelativeLinks(contents, directory);
	return demoteHeadings(withLinks, source.demote ?? 0);
};

export const readDocument = (
	source: DocSource | DocSource[],
): ParsedDocument => {
	const sources = Array.isArray(source) ? source : [source];
	const markdown = sources.map(readSource).join("\n\n");
	const document = parseMarkdown(markdown);
	const first = document.blocks[0];
	if (first?.type !== "heading" || first.level !== 1) {
		return normalizeDocumentHeadings(document.blocks, document.headings);
	}
	return normalizeDocumentHeadings(
		document.blocks.slice(1),
		document.headings.filter((heading) => heading.id !== first.id),
	);
};
