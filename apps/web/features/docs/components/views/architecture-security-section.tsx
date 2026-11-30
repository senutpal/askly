"use client";

import { Lock, Share2, ShieldCheck } from "lucide-react";
import { InfoCard } from "../cards";

export const ArchitectureSecuritySection = () => (
	<section>
		<InfoCard variant="heading" icon={ShieldCheck}>
			Security & Isolation
		</InfoCard>
		<div className="grid md:grid-cols-2 gap-6">
			<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
				<div className="flex items-center gap-2 mb-4">
					<Share2 className="w-5 h-5 text-zinc-900 dark:text-white" />
					<h4 className="font-medium text-zinc-900 dark:text-white">
						Multi-Tenancy
					</h4>
				</div>
				<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4 leading-relaxed">
					Data isolation is enforced at the database query level. Every
					operation requires an Organization ID, ensuring complete separation of
					data between different organizations.
				</p>
				<ul className="space-y-2 text-sm text-zinc-500">
					<li className="flex gap-2">
						<div className="w-4 h-4 text-green-500">✓</div> Isolated knowledge
						bases
					</li>
					<li className="flex gap-2">
						<div className="w-4 h-4 text-green-500">✓</div> Separate analytics
						pipelines
					</li>
				</ul>
			</div>

			<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
				<div className="flex items-center gap-2 mb-4">
					<Lock className="w-5 h-5 text-zinc-900 dark:text-white" />
					<h4 className="font-medium text-zinc-900 dark:text-white">
						Security Standards
					</h4>
				</div>
				<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4 leading-relaxed">
					All communications are encrypted via TLS. Authentication is handled
					via Clerk JWTs, and sensitive configuration is encrypted at rest using
					AES-256-GCM.
				</p>
				<ul className="space-y-2 text-sm text-zinc-500">
					<li className="flex gap-2">
						<div className="w-4 h-4 text-green-500">✓</div> Zod schema
						validation
					</li>
					<li className="flex gap-2">
						<div className="w-4 h-4 text-green-500">✓</div> Row-level security
						policies
					</li>
				</ul>
			</div>
		</div>
	</section>
);
