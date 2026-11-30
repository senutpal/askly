"use client";

import { CheckCircle2, MessageSquare, Shield } from "lucide-react";
import Link from "next/link";
import { FeatureCard, InfoCard } from "../cards";

export const UsageGuideTeamSection = () => (
	<>
		<section>
			<InfoCard variant="heading" icon={Shield}>
				Team & Security
			</InfoCard>
			<div className="grid md:grid-cols-2 gap-6">
				<div className="space-y-4">
					<h3 className="text-lg font-medium text-zinc-900 dark:text-white">
						Managing Members
					</h3>
					<div className="pl-4 border-l-2 border-zinc-200 dark:border-zinc-800 space-y-4">
						<div>
							<span className="block text-sm font-medium text-zinc-900 dark:text-white">
								Invitation Flow
							</span>
							<p className="text-sm text-zinc-500">
								Go to Settings &rarr; Organization &rarr; Invite Members. Enter
								email addresses to send access links.
							</p>
						</div>
						<div>
							<span className="block text-sm font-medium text-zinc-900 dark:text-white">
								Roles
							</span>
							<ul className="mt-1 space-y-1 text-sm text-zinc-500">
								<li>
									<strong className="text-zinc-700 dark:text-zinc-300">
										Admin:
									</strong>{" "}
									Full access including billing.
								</li>
								<li>
									<strong className="text-zinc-700 dark:text-zinc-300">
										Member:
									</strong>{" "}
									View conversations and analytics only.
								</li>
							</ul>
						</div>
					</div>
				</div>

				<div className="space-y-4">
					<h3 className="text-lg font-medium text-zinc-900 dark:text-white">
						Plugin Security
					</h3>
					<div className="p-5 rounded-xl border border-zinc-200 bg-white dark:bg-zinc-900/40 dark:border-zinc-800">
						<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
							When configuring integrations like Vapi Voice:
						</p>
						<div className="flex items-center gap-3 text-sm text-zinc-500">
							<Shield className="w-4 h-4 text-green-500" />
							<span>Secrets are encrypted (AES-256-GCM)</span>
						</div>
						<div className="flex items-center gap-3 text-sm text-zinc-500 mt-2">
							<Shield className="w-4 h-4 text-green-500" />
							<span>Keys are never exposed to the client</span>
						</div>
					</div>
				</div>
			</div>
		</section>

		<section>
			<InfoCard variant="heading" icon={CheckCircle2}>
				Best Practices
			</InfoCard>
			<div className="grid md:grid-cols-2 gap-4">
				<FeatureCard
					variant="check"
					text="Update the Knowledge Base regularly with new policies and announcements."
				/>
				<FeatureCard
					variant="check"
					text="Monitor conversations daily to identify issues and opportunities."
				/>
				<FeatureCard
					variant="check"
					text="Review weekly analytics to understand peak usage patterns."
				/>
				<FeatureCard
					variant="check"
					text="Respond promptly when the AI escalates complex queries."
				/>
				<FeatureCard
					variant="check"
					text="Refresh quick suggestions seasonally based on user trends."
				/>
			</div>
		</section>

		<div className="mt-20 pt-8 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-sm text-zinc-500">
			<p>Need assistance?</p>
			<Link
				href="/docs/troubleshooting"
				className="flex items-center gap-2 hover:text-zinc-900 dark:hover:text-white transition-colors"
			>
				<MessageSquare className="w-4 h-4" />
				Contact Support
			</Link>
		</div>
	</>
);
