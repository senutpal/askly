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
					className="font-medium text-link-accent underline decoration-link-accent/40 underline-offset-4 transition-colors duration-150 hover:decoration-link-accent"
					href={href}
					key={`link-${index}`}
					rel={external ? "noreferrer" : undefined}
					target={external ? "_blank" : undefined}
				>
					{linkText}
				</a>,
			);
		} else if (bold !== undefined) {
			nodes.push(
				<strong className="font-semibold text-foreground" key={`bold-${index}`}>
					{bold}
				</strong>,
			);
		} else if (code !== undefined) {
			nodes.push(
				<code
					className="rounded-md border border-hairline bg-surface-2 px-1.5 py-0.5 font-mono text-[0.8125rem] text-foreground"
					key={`code-${index}`}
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
