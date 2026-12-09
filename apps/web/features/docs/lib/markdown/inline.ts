import type { InlineNode } from "./types";

const findClosing = (value: string, marker: string, from: number) =>
	value.indexOf(marker, from);

export const parseInline = (input: string): InlineNode[] => {
	const nodes: InlineNode[] = [];
	let buffer = "";
	let index = 0;

	const flush = () => {
		if (buffer.length === 0) return;
		nodes.push({ type: "text", value: buffer });
		buffer = "";
	};

	while (index < input.length) {
		const char = input[index] ?? "";

		if (char === "\\" && index + 1 < input.length) {
			buffer += input[index + 1] ?? "";
			index += 2;
			continue;
		}

		if (char === "`") {
			const end = findClosing(input, "`", index + 1);
			if (end > index) {
				flush();
				nodes.push({ type: "code", value: input.slice(index + 1, end) });
				index = end + 1;
				continue;
			}
		}

		if (input.startsWith("**", index) || input.startsWith("__", index)) {
			const marker = input.slice(index, index + 2);
			const end = findClosing(input, marker, index + 2);
			if (end > index + 2) {
				flush();
				nodes.push({
					type: "strong",
					children: parseInline(input.slice(index + 2, end)),
				});
				index = end + 2;
				continue;
			}
		}

		if (char === "*" || char === "_") {
			const end = findClosing(input, char, index + 1);
			if (end > index + 1) {
				flush();
				nodes.push({
					type: "emphasis",
					children: parseInline(input.slice(index + 1, end)),
				});
				index = end + 1;
				continue;
			}
		}

		if (char === "[") {
			const close = input.indexOf("](", index + 1);
			const end = close === -1 ? -1 : input.indexOf(")", close + 2);
			if (close !== -1 && end !== -1) {
				flush();
				nodes.push({
					type: "link",
					href: input.slice(close + 2, end).trim(),
					children: parseInline(input.slice(index + 1, close)),
				});
				index = end + 1;
				continue;
			}
		}

		buffer += char;
		index += 1;
	}

	flush();
	return nodes;
};

export const plainText = (nodes: InlineNode[]): string =>
	nodes
		.map((node) => {
			switch (node.type) {
				case "text":
				case "code":
					return node.value;
				case "strong":
				case "emphasis":
				case "link":
					return plainText(node.children);
				default:
					return "";
			}
		})
		.join("");

export const slugify = (value: string): string => {
	const slug = value
		.toLowerCase()
		.replace(/[`*_~]/g, "")
		.replace(/[^a-z0-9\s-]/g, " ")
		.trim()
		.replace(/\s+/g, "-")
		.replace(/-+/g, "-");
	return slug.length > 0 ? slug : "section";
};
