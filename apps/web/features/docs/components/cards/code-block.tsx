"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export const CodeBlock = ({
	code,
	filename,
	language,
}: {
	code: string;
	filename?: string;
	language?: string;
}) => {
	const [copied, setCopied] = useState(false);
	const label = filename ?? language ?? "Code";

	const handleCopy = async () => {
		await navigator.clipboard.writeText(code);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	return (
		<div className="group my-6 overflow-hidden rounded-xl border border-hairline bg-surface-1">
			<div className="flex items-center justify-between gap-3 border-b border-hairline bg-surface-2 px-4 py-2">
				<span className="truncate font-mono text-xs text-ink-subtle">
					{label}
				</span>
				<button
					type="button"
					onClick={handleCopy}
					aria-label={copied ? "Copied code" : "Copy code"}
					className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-1 text-ink-subtle transition-colors duration-150 hover:border-hairline-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:size-8 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
				>
					{copied ? (
						<Check aria-hidden="true" className="size-4" />
					) : (
						<Copy aria-hidden="true" className="size-4" />
					)}
				</button>
			</div>

			<div
				className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				// biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable code needs keyboard access
				tabIndex={0}
			>
				<pre className="p-4 font-mono text-sm leading-relaxed text-ink-muted sm:p-5">
					<code>{code}</code>
				</pre>
			</div>
		</div>
	);
};
