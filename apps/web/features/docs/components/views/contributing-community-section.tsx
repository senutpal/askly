"use client";

import {
	Bug,
	CheckCircle2,
	Github,
	MessageSquare,
	Scale,
	Users,
} from "lucide-react";
import { InfoCard } from "../cards";

export const ContributingCommunitySection = () => (
	<section>
		<InfoCard variant="heading" icon={Users}>
			Community & License
		</InfoCard>
		<div className="grid md:grid-cols-2 gap-6">
			<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
				<div className="flex items-center gap-2 mb-4">
					<Scale className="w-5 h-5 text-zinc-900 dark:text-white" />
					<h4 className="font-medium text-zinc-900 dark:text-white">License</h4>
				</div>
				<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6 leading-relaxed">
					Askly is licensed under the GNU General Public License v3.0. By
					contributing, you agree that your contributions will be licensed under
					the same license.
				</p>
				<a
					href="https://github.com/senutpal/askly/blob/main/LICENSE"
					target="_blank"
					rel="noopener noreferrer"
					className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400 flex items-center gap-1"
				>
					View Full License <CheckCircle2 className="w-3 h-3" />
				</a>
			</div>

			<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
				<div className="flex items-center gap-2 mb-4">
					<MessageSquare className="w-5 h-5 text-zinc-900 dark:text-white" />
					<h4 className="font-medium text-zinc-900 dark:text-white">
						Join the Conversation
					</h4>
				</div>
				<div className="space-y-4">
					<a
						href="https://github.com/senutpal/askly"
						target="_blank"
						rel="noopener noreferrer"
						className="flex items-center gap-3 group"
					>
						<div className="p-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 group-hover:border-zinc-300 dark:group-hover:border-zinc-600 transition-colors">
							<Github className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
						</div>
						<span className="text-sm text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
							Star on GitHub
						</span>
					</a>

					<a
						href="https://github.com/senutpal/askly/issues"
						target="_blank"
						rel="noopener noreferrer"
						className="flex items-center gap-3 group"
					>
						<div className="p-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 group-hover:border-zinc-300 dark:group-hover:border-zinc-600 transition-colors">
							<Bug className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
						</div>
						<span className="text-sm text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
							Report Issues
						</span>
					</a>

					<a
						href="https://github.com/senutpal/askly/discussions"
						target="_blank"
						rel="noopener noreferrer"
						className="flex items-center gap-3 group"
					>
						<div className="p-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 group-hover:border-zinc-300 dark:group-hover:border-zinc-600 transition-colors">
							<MessageSquare className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
						</div>
						<span className="text-sm text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors">
							Join Discussions
						</span>
					</a>
				</div>
			</div>
		</div>
	</section>
);
