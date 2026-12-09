export type InlineNode =
	| { type: "text"; value: string }
	| { type: "strong"; children: InlineNode[] }
	| { type: "emphasis"; children: InlineNode[] }
	| { type: "code"; value: string }
	| { type: "link"; href: string; children: InlineNode[] };

export interface TocEntry {
	level: number;
	id: string;
	title: string;
}

export interface HeadingBlock {
	type: "heading";
	level: number;
	id: string;
	children: InlineNode[];
}

export interface ParagraphBlock {
	type: "paragraph";
	children: InlineNode[];
}

export interface CodeBlockData {
	type: "code";
	language: string;
	filename?: string;
	code: string;
}

export interface ListItemData {
	children: InlineNode[];
	sub?: ListBlock;
}

export interface ListBlock {
	type: "list";
	ordered: boolean;
	items: ListItemData[];
}

export type CalloutTone = "note" | "tip" | "warning" | "important" | "quote";

export interface QuoteBlock {
	type: "quote";
	tone: CalloutTone;
	title?: string;
	blocks: Block[];
}

export interface TableBlock {
	type: "table";
	head: InlineNode[][];
	rows: InlineNode[][][];
}

export interface DividerBlock {
	type: "divider";
}

export interface SlotBlock {
	type: "slot";
	name: string;
}

export type Block =
	| HeadingBlock
	| ParagraphBlock
	| CodeBlockData
	| ListBlock
	| QuoteBlock
	| TableBlock
	| DividerBlock
	| SlotBlock;

export interface ParsedDocument {
	blocks: Block[];
	headings: TocEntry[];
}
