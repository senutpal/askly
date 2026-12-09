import { parseInline } from "./inline";
import type { ListBlock, ListItemData } from "./types";

export const bulletPattern = /^(\s*)([-*+]|\d+\.)\s+(.*)$/;

interface MutableListItem {
	indent: number;
	ordered: boolean;
	text: string;
	children: MutableListItem[];
}

const toListItem = (item: MutableListItem): ListItemData => {
	const sub: ListBlock | undefined =
		item.children.length > 0
			? {
					type: "list",
					ordered: item.children[0]?.ordered ?? false,
					items: item.children.map(toListItem),
				}
			: undefined;
	return sub
		? { children: parseInline(item.text), sub }
		: { children: parseInline(item.text) };
};

export const parseList = (lines: string[], start: number) => {
	const root: MutableListItem[] = [];
	const stack: { indent: number; items: MutableListItem[] }[] = [
		{ indent: -1, items: root },
	];
	let index = start;

	while (index < lines.length) {
		const line = lines[index] ?? "";
		if (line.trim() === "") {
			if (bulletPattern.test(lines[index + 1] ?? "")) {
				index += 1;
				continue;
			}
			break;
		}
		const match = bulletPattern.exec(line);
		if (!match) {
			const current = stack[stack.length - 1];
			const item = current?.items[current.items.length - 1];
			if (item && /^\s+/.test(line)) {
				item.text = `${item.text} ${line.trim()}`;
				index += 1;
				continue;
			}
			break;
		}
		const indent = match[1]?.length ?? 0;
		while (
			stack.length > 1 &&
			indent < (stack[stack.length - 1]?.indent ?? 0)
		) {
			stack.pop();
		}
		const current = stack[stack.length - 1] ?? { indent: -1, items: root };
		if (indent > current.indent && current.items.length > 0) {
			const parent = current.items[current.items.length - 1];
			if (parent) {
				stack.push({ indent, items: parent.children });
			}
		}
		const parent = stack[stack.length - 1] ?? current;
		parent.items.push({
			indent,
			ordered: (match[2] ?? "").endsWith("."),
			text: match[3] ?? "",
			children: [],
		});
		index += 1;
	}

	const block: ListBlock = {
		type: "list",
		ordered: root[0]?.ordered ?? false,
		items: root.map(toListItem),
	};
	return { block, next: index };
};
