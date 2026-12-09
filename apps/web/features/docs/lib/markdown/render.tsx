import type React from "react";
import { CodeBlock } from "../../components/cards/code-block";
import { normalizeHeadingBlocks } from "./headings";
import { resolveDocHref } from "./links";
import type {
	Block,
	CalloutTone,
	InlineNode,
	ListBlock,
	QuoteBlock,
} from "./types";

const headingClasses: Record<number, string> = {
	1: "mt-12 text-4xl font-extrabold tracking-tight text-foreground first:mt-0",
	2: "mt-12 border-b border-hairline pb-2 text-2xl font-bold tracking-tight text-foreground first:mt-0",
	3: "mt-8 text-xl font-semibold tracking-tight text-foreground",
	4: "mt-6 text-lg font-semibold text-foreground",
	5: "mt-6 text-base font-semibold text-foreground",
	6: "mt-6 text-sm font-semibold uppercase tracking-wide text-ink-subtle",
};

const toneClasses: Record<CalloutTone, string> = {
	note: "border-l-link-accent bg-surface-2 text-ink-muted",
	tip: "border-l-emerald-500 bg-surface-2 text-ink-muted",
	warning: "border-l-amber-500 bg-surface-2 text-ink-muted",
	important: "border-l-rose-500 bg-surface-2 text-ink-muted",
	quote: "border-l-hairline-strong bg-surface-2 text-ink-muted",
};

const toneTitles: Record<CalloutTone, string> = {
	note: "Note",
	tip: "Tip",
	warning: "Warning",
	important: "Important",
	quote: "Note",
};

const renderInline = (node: InlineNode, key: string): React.ReactNode => {
	switch (node.type) {
		case "text":
			return node.value;
		case "code":
			return (
				<code
					key={key}
					className="rounded-md border border-hairline bg-surface-2 px-1.5 py-0.5 font-mono text-sm font-medium text-foreground"
				>
					{node.value}
				</code>
			);
		case "strong":
			return (
				<strong key={key} className="font-semibold text-foreground">
					{node.children.map((child, index) =>
						renderInline(child, `${key}-${index}`),
					)}
				</strong>
			);
		case "emphasis":
			return (
				<em key={key} className="italic">
					{node.children.map((child, index) =>
						renderInline(child, `${key}-${index}`),
					)}
				</em>
			);
		case "link": {
			const href = resolveDocHref(node.href);
			const external = /^https?:/.test(href);
			return (
				<a
					key={key}
					href={href}
					target={external ? "_blank" : undefined}
					rel={external ? "noopener noreferrer" : undefined}
					className="font-medium text-link-accent underline decoration-hairline-strong underline-offset-4 transition-colors hover:decoration-link-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				>
					{node.children.map((child, index) =>
						renderInline(child, `${key}-${index}`),
					)}
				</a>
			);
		}
	}
};

const renderList = (block: ListBlock, key: string): React.ReactNode => {
	const ListTag = block.ordered ? "ol" : "ul";
	const listClass = block.ordered
		? "mt-4 list-decimal space-y-2 pl-6 text-ink-muted marker:text-ink-subtle"
		: "mt-4 list-disc space-y-2 pl-6 text-ink-muted marker:text-ink-subtle";
	const items = block.items.map((item, index) => ({
		item,
		itemKey: `${key}-item-${index}`,
	}));
	return (
		<ListTag key={key} className={listClass}>
			{items.map(({ item, itemKey }) => (
				<li key={itemKey} className="pl-1 leading-7">
					{item.children.map((child, childIndex) =>
						renderInline(child, `${itemKey}-${childIndex}`),
					)}
					{item.sub ? renderList(item.sub, `${itemKey}-sub`) : null}
				</li>
			))}
		</ListTag>
	);
};

const renderQuote = (
	block: QuoteBlock,
	key: string,
	slots?: Record<string, React.ReactNode>,
): React.ReactNode => {
	const showTitle = block.tone !== "quote" || Boolean(block.title);
	return (
		<div
			key={key}
			role="note"
			className={`my-6 rounded-xl border-l-4 px-5 py-4 ${toneClasses[block.tone]}`}
		>
			{showTitle ? (
				<p className="mb-2 text-sm font-semibold text-foreground">
					{block.title ?? toneTitles[block.tone]}
				</p>
			) : null}
			<div className="space-y-2 text-sm leading-6 [&>p]:mt-0">
				{block.blocks.map((child, index) =>
					renderBlock(child, `${key}-${index}`, slots),
				)}
			</div>
		</div>
	);
};

const renderBlock = (
	block: Block,
	key: string,
	slots?: Record<string, React.ReactNode>,
): React.ReactNode => {
	switch (block.type) {
		case "heading": {
			const Tag = `h${Math.min(6, Math.max(1, block.level))}` as
				| "h1"
				| "h2"
				| "h3"
				| "h4"
				| "h5"
				| "h6";
			return (
				<Tag
					key={key}
					id={block.id}
					className={`scroll-mt-24 ${headingClasses[block.level] ?? headingClasses[2]}`}
				>
					{block.children.map((child, index) =>
						renderInline(child, `${key}-${index}`),
					)}
				</Tag>
			);
		}
		case "paragraph":
			return (
				<p key={key} className="mt-4 leading-7 text-ink-muted">
					{block.children.map((child, index) =>
						renderInline(child, `${key}-${index}`),
					)}
				</p>
			);
		case "code":
			return (
				<CodeBlock
					key={key}
					code={block.code}
					filename={block.filename}
					language={block.language}
				/>
			);
		case "list":
			return renderList(block, key);
		case "quote":
			return renderQuote(block, key, slots);
		case "table": {
			const head = block.head.map((cell, index) => ({
				cell,
				cellKey: `${key}-head-${index}`,
			}));
			const rows = block.rows.map((row, rowIndex) => ({
				cells: row.map((cell, cellIndex) => ({
					cell,
					cellKey: `${key}-row-${rowIndex}-${cellIndex}`,
				})),
				rowKey: `${key}-row-${rowIndex}`,
			}));
			return (
				<div
					key={key}
					className="my-6 overflow-x-auto rounded-xl border border-hairline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					// biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable table needs keyboard access
					tabIndex={0}
				>
					<table className="w-full border-collapse text-left text-sm">
						<thead className="bg-surface-2">
							<tr>
								{head.map(({ cell, cellKey }) => (
									<th
										key={cellKey}
										className="border-b border-hairline px-4 py-3 font-semibold text-foreground"
									>
										{cell.map((child, childIndex) =>
											renderInline(child, `${cellKey}-${childIndex}`),
										)}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{rows.map(({ cells, rowKey }) => (
								<tr
									key={rowKey}
									className="border-b border-hairline last:border-0"
								>
									{cells.map(({ cell, cellKey }) => (
										<td
											key={cellKey}
											className="px-4 py-3 align-top text-ink-muted"
										>
											{cell.map((child, childIndex) =>
												renderInline(child, `${cellKey}-${childIndex}`),
											)}
										</td>
									))}
								</tr>
							))}
						</tbody>
					</table>
				</div>
			);
		}
		case "divider":
			return <hr key={key} className="my-10 border-hairline" />;
		case "slot":
			return <div key={key}>{slots?.[block.name]}</div>;
	}
};

export const Markdown = ({
	blocks,
	slots,
}: {
	blocks: Block[];
	slots?: Record<string, React.ReactNode>;
}) => {
	const normalized = normalizeHeadingBlocks(blocks);
	return (
		<>
			{normalized.map((block, index) =>
				renderBlock(block, `block-${index}`, slots),
			)}
		</>
	);
};
