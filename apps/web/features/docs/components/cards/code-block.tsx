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

	const handleCopy = async () => {
		await navigator.clipboard.writeText(code);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	return (
		<div className="group relative my-6 overflow-hidden rounded-xl border border-white/10 bg-[#0D0D0D] shadow-2xl">
			<div className="flex items-center justify-between border-b border-white/5 bg-white/5 px-4 py-3">
				<div className="flex items-center gap-2">
					<div className="h-3 w-3 rounded-full bg-[#FF5F56]" />
					<div className="h-3 w-3 rounded-full bg-[#FFBD2E]" />
					<div className="h-3 w-3 rounded-full bg-[#27C93F]" />
				</div>
				{filename || language ? (
					<span className="text-xs font-mono text-zinc-500">
						{filename ?? language}
					</span>
				) : null}
			</div>

			<div className="relative overflow-x-auto p-6">
				<pre className="font-[family-name:var(--font-mono)] text-sm leading-relaxed text-zinc-300">
					<code>{code}</code>
				</pre>
			</div>

			<button
				type="button"
				onClick={handleCopy}
				className="absolute top-14 right-4 rounded-md bg-white/5 p-2 text-zinc-400 opacity-0 transition-all duration-200 hover:bg-white/10 hover:text-white group-hover:opacity-100 focus:opacity-100"
			>
				{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
			</button>
		</div>
	);
};
