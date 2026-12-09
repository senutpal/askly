import type { ReactNode } from "react";

const INLINE = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;

export const ChangelogInline = ({ text }: { text: string }) => {
	const nodes: ReactNode[] = [];
	const pattern = new RegExp(INLINE.source, "g");
	let lastIndex = 0;
	let match = pattern.exec(text);

	while (match) {
		const index = match.index;
		if (index > lastIndex) {
			nodes.push(text.slice(lastIndex, index));
		}
		const [, linkText, href, bold, code] = match;
		if (linkText !== undefined && href !== undefined) {
			const external = /^https?:/.test(href);
			nodes.push(
				<a
					href={href}
					key={index}
					rel={external ? "noreferrer" : undefined}
					target={external ? "_blank" : undefined}
				>
					{linkText}
				</a>,
			);
		} else if (bold !== undefined) {
			nodes.push(
				<strong className="font-semibold text-foreground" key={index}>
					{bold}
				</strong>,
			);
		} else if (code !== undefined) {
			nodes.push(
				<code
					className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground"
					key={index}
				>
					{code}
				</code>,
			);
		}
		lastIndex = index + match[0].length;
		match = pattern.exec(text);
	}

	if (lastIndex < text.length) {
		nodes.push(text.slice(lastIndex));
	}

	return <>{nodes}</>;
};
