"use client";

import { AlertCircle } from "lucide-react";
import { InfoCard } from "../cards";

const errorCodes = [
	{
		code: "UNAUTHORIZED",
		label: "Invalid or expired contact session or challenge token.",
	},
	{
		code: "FORBIDDEN",
		label: "The contact session does not own the conversation or organization.",
	},
	{
		code: "NOT_FOUND",
		label:
			"The conversation, document, organization, or settings were not found.",
	},
	{
		code: "BAD_REQUEST",
		label: "Invalid input, a resolved conversation, or an oversized message.",
	},
	{
		code: "RATE_LIMITED",
		label:
			"A session or organization limit was reached. Includes retryAfterMs.",
	},
];

export const ApiReferenceErrorSection = () => (
	<section>
		<InfoCard variant="heading" icon={AlertCircle}>
			Error Handling & Limits
		</InfoCard>
		<div className="grid md:grid-cols-2 gap-6">
			<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 transition-all">
				<h4 className="font-medium mb-4 text-zinc-900 dark:text-white">
					Convex Error Codes
				</h4>
				<ul className="space-y-3">
					{errorCodes.map((err) => (
						<li key={err.code} className="flex items-start gap-3 text-sm">
							<span className="font-mono font-bold text-red-500">
								{err.code}
							</span>
							<span className="text-zinc-600 dark:text-zinc-400">
								{err.label}
							</span>
						</li>
					))}
				</ul>
			</div>

			<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 transition-all">
				<h4 className="font-medium mb-4 text-zinc-900 dark:text-white">
					Rate Limits
				</h4>
				<ul className="space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
					<li className="flex items-center gap-2">
						<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
						Messages are limited per contact session and per organization;
						conversations, challenges, contact sessions, and organization
						validation have their own limits.
					</li>
					<li className="flex items-center gap-2">
						<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
						Askly's rate limits return RATE_LIMITED with retryAfterMs. Provider
						throttling may return a different error.
					</li>
					<li className="flex items-center gap-2">
						<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
						File Storage: Max 10MB per upload and 500 files per organization
					</li>
					<li className="flex items-center gap-2">
						<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
						AI Inference: Subject to the configured LLM provider limits
					</li>
				</ul>
			</div>
		</div>
	</section>
);
