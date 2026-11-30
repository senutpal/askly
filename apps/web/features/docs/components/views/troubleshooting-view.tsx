import {
	Bug,
	FileWarning,
	Globe,
	HelpCircle,
	RefreshCw,
	Search,
	Server,
	Settings,
	Terminal,
} from "lucide-react";
import Link from "next/link";
import { FeatureCard, InfoCard, LinkCard, NoticeCard } from "../cards";
import { DocLayout } from "../doc-layout";

export const TroubleshootingView = () => {
	return (
		<DocLayout
			title="Troubleshooting"
			description="Diagnose and resolve common issues encountered during installation, configuration, and deployment."
		>
			<div className="space-y-24">
				<section>
					<InfoCard variant="heading" icon={Terminal}>
						Installation Issues
					</InfoCard>
					<div className="grid md:grid-cols-1 gap-6">
						<NoticeCard variant="solution" title="pnpm command not found">
							<p className="mb-2">
								The system cannot locate the package manager.
							</p>
							<InfoCard variant="code" code="npm install -g pnpm" />
						</NoticeCard>

						<NoticeCard
							variant="solution"
							title="Node version mismatch"
							severity="warning"
						>
							<p className="mb-2">
								This project requires Node.js{" "}
								<span className="font-mono font-medium text-zinc-900 dark:text-zinc-200">
									v20.0.0
								</span>{" "}
								or higher.
							</p>
							<InfoCard variant="code" code="nvm install 20&#10;nvm use 20" />
						</NoticeCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Settings}>
						Environment Configuration
					</InfoCard>
					<div className="grid md:grid-cols-2 gap-6">
						<NoticeCard variant="solution" title="Missing Convex URL">
							<p className="mb-4 leading-relaxed">
								The application cannot connect to the backend. Ensure the
								variable is defined in your local environment file.
							</p>
							<div className="p-3 rounded bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 font-mono text-xs">
								NEXT_PUBLIC_CONVEX_URL=...
							</div>
							<p className="mt-4 text-xs italic opacity-70">
								Restart the dev server after changing .env files.
							</p>
						</NoticeCard>

						<NoticeCard variant="solution" title="Clerk Auth Failed">
							<p className="mb-4 leading-relaxed">
								Authentication errors usually stem from mismatched API keys or
								incorrect callback configurations.
							</p>
							<div className="space-y-2">
								<FeatureCard variant="bullet">
									Verify keys match Clerk dashboard
								</FeatureCard>
								<FeatureCard variant="bullet">
									Check allowed callback URLs
								</FeatureCard>
							</div>
						</NoticeCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Bug}>
						Widget Behavior
					</InfoCard>
					<div className="grid md:grid-cols-2 gap-6">
						<NoticeCard variant="solution" title="Widget Not Appearing">
							<div className="space-y-2 mt-2">
								<FeatureCard variant="bullet">
									Check browser console for red errors
								</FeatureCard>
								<FeatureCard variant="bullet">
									Verify Organization ID is correct
								</FeatureCard>
								<FeatureCard variant="bullet">
									Clear browser cache and local storage
								</FeatureCard>
							</div>
						</NoticeCard>

						<NoticeCard variant="solution" title="Messages Not Sending">
							<div className="space-y-2 mt-2">
								<FeatureCard variant="bullet">
									Verify Convex backend is running
								</FeatureCard>
								<FeatureCard variant="bullet">
									Check{" "}
									<code className="text-xs bg-zinc-100 dark:bg-zinc-800 px-1 rounded">
										NEXT_PUBLIC_CONVEX_URL
									</code>
								</FeatureCard>
								<FeatureCard variant="bullet">
									Review network tab for 500/404 errors
								</FeatureCard>
							</div>
						</NoticeCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Server}>
						Build & Deploy
					</InfoCard>
					<div className="space-y-6">
						<NoticeCard variant="solution" title="TypeScript Errors">
							<p className="mb-2">
								Run the type checker locally before pushing to catch
								inconsistencies.
							</p>
							<InfoCard variant="code" code="pnpm typecheck&#10;pnpm build" />
						</NoticeCard>

						<NoticeCard variant="solution" title="Vercel Deployment Failed">
							<div className="grid md:grid-cols-2 gap-4 mt-2">
								<FeatureCard variant="bullet">
									Check Environment Variables in Vercel Settings
								</FeatureCard>
								<FeatureCard variant="bullet">
									Verify Build Command is{" "}
									<code className="text-xs bg-zinc-100 dark:bg-zinc-800 px-1 rounded">
										pnpm build
									</code>
								</FeatureCard>
								<FeatureCard variant="bullet">
									Check Root Directory configuration
								</FeatureCard>
								<FeatureCard variant="bullet">
									Review Build Logs for specific error stacks
								</FeatureCard>
							</div>
						</NoticeCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={HelpCircle}>
						Need More Help?
					</InfoCard>
					<div className="grid md:grid-cols-2 gap-4">
						<LinkCard
							variant="action"
							title="GitHub Issues"
							desc="Search existing issues or report a new bug to the maintainers."
							href="https://github.com/senutpal/askly/issues"
							icon={FileWarning}
						/>
						<LinkCard
							variant="action"
							title="Browser Console"
							desc="Check F12 Developer Tools for specific error messages."
							href="#"
							icon={Search}
						/>
					</div>
					<div className="mt-6 p-4 rounded-lg bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 flex gap-3">
						<RefreshCw className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
						<p className="text-sm text-blue-700 dark:text-blue-300">
							Tip: Always try deleting{" "}
							<code className="px-1 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40">
								node_modules
							</code>{" "}
							and running{" "}
							<code className="px-1 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40">
								pnpm install
							</code>{" "}
							if you encounter inexplicable dependency errors.
						</p>
					</div>
				</section>

				<div className="pt-8 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-sm text-zinc-500">
					<p>Resolved your issue?</p>
					<Link
						href="/docs"
						className="flex items-center gap-2 hover:text-zinc-900 dark:hover:text-white transition-colors"
					>
						<Globe className="w-4 h-4" />
						Return to Documentation
					</Link>
				</div>
			</div>
		</DocLayout>
	);
};
