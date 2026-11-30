"use client";

import { AlertCircle } from "lucide-react";
import { InfoCard } from "../cards";

export const ApiReferenceErrorSection = () => (
	<section>
		<InfoCard variant="heading" icon={AlertCircle}>
			Error Handling & Limits
		</InfoCard>
		<div className="grid md:grid-cols-2 gap-6">
			<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800 transition-all">
				<h4 className="font-medium mb-4 text-zinc-900 dark:text-white">
					Common Errors
				</h4>
				<ul className="space-y-3">
					{[
						{
							code: "401",
							label: "Unauthorized - Check Organization ID",
						},
						{
							code: "429",
							label: "Too Many Requests - Rate limit exceeded",
						},
						{
							code: "500",
							label: "Internal Server Error - Retry operation",
						},
					].map((err) => (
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
						Standard API: Managed by Convex infrastructure
					</li>
					<li className="flex items-center gap-2">
						<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
						File Storage: Max 10MB per upload
					</li>
					<li className="flex items-center gap-2">
						<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
						AI Inference: Subject to LLM provider limits
					</li>
				</ul>
			</div>
		</div>
	</section>
);
