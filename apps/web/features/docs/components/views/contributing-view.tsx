import {
	AlertCircle,
	Bug,
	Code2,
	FileText,
	GitMerge,
	GitPullRequest,
	Heart,
	Sparkles,
	Terminal,
} from "lucide-react";
import { FeatureCard, InfoCard, LinkCard, StepCard } from "../cards";
import { DocLayout } from "../doc-layout";
import { ContributingCommunitySection } from "./contributing-community-section";

export const ContributingView = () => {
	return (
		<DocLayout
			title="Contributing"
			description="Help us make Askly better. Whether you're fixing bugs, improving docs, or adding features, we welcome your contribution."
		>
			<div className="space-y-24">
				<section className="border-b border-zinc-200 dark:border-zinc-800 pb-12">
					<p className="text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed">
						Thank you for your interest in contributing to Askly! This project
						is open source under the
						<span className="font-semibold text-zinc-900 dark:text-white">
							{" "}
							GNU GPL v3.0 license
						</span>
						. We value all contributions from the community.
					</p>
				</section>

				<section>
					<InfoCard variant="heading" icon={Heart}>
						Ways to Contribute
					</InfoCard>
					<div className="grid md:grid-cols-2 gap-4">
						<LinkCard
							variant="contribute"
							title="Report Bugs"
							desc="Found a bug? Create an issue on GitHub with detailed reproduction steps to help us squash it."
							icon={Bug}
							href="https://github.com/senutpal/askly/issues"
						/>
						<LinkCard
							variant="contribute"
							title="Suggest Features"
							desc="Have an idea? Share it! Open an issue labeled 'feature request' and discuss it with the community."
							icon={Sparkles}
							href="https://github.com/senutpal/askly/issues"
						/>
						<LinkCard
							variant="contribute"
							title="Improve Docs"
							desc="Help others learn! Submit pull requests to fix typos, clarify guides, or add missing examples."
							icon={FileText}
							href="https://github.com/senutpal/askly"
						/>
						<LinkCard
							variant="contribute"
							title="Write Code"
							desc="Fix bugs, add features, or refactor code. Check out 'good first issues' if you're just starting."
							icon={Code2}
							href="https://github.com/senutpal/askly/pulls"
						/>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Terminal}>
						Development Setup
					</InfoCard>
					<div className="mt-8">
						<StepCard variant="timeline" number="01" title="Fork and Clone">
							<p className="mb-4">
								Start by forking the repository to your GitHub account, then
								clone it locally.
							</p>
							<InfoCard
								variant="code"
								code={`# Replace YOUR_USERNAME with your GitHub handle
git clone https://github.com/YOUR_USERNAME/askly.git
cd askly`}
							/>
						</StepCard>

						<StepCard
							variant="timeline"
							number="02"
							title="Install Dependencies"
						>
							<p className="mb-4">
								We use{" "}
								<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono">
									pnpm
								</code>{" "}
								for package management.
							</p>
							<InfoCard variant="code" code="pnpm install" />
						</StepCard>

						<StepCard variant="timeline" number="03" title="Create Branch">
							<p className="mb-4">
								Create a descriptive branch for your work. Avoid working
								directly on <code className="text-xs font-mono">main</code>.
							</p>
							<InfoCard
								variant="code"
								code="git checkout -b feature/your-feature-name"
							/>
						</StepCard>

						<StepCard variant="timeline" number="04" title="Code Standards">
							<p className="mb-4">
								Ensure your code meets our quality guidelines before submitting.
							</p>
							<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
								<div className="space-y-3">
									<FeatureCard
										variant="guideline"
										label="Use TypeScript for type safety"
									/>
									<FeatureCard
										variant="guideline"
										label="Format code with Prettier before committing"
									/>
									<FeatureCard
										variant="guideline"
										label="Run linter: pnpm lint"
									/>
									<FeatureCard
										variant="guideline"
										label="Write meaningful commit messages"
									/>
									<FeatureCard
										variant="guideline"
										label="Keep pull requests focused on a single feature"
									/>
								</div>
							</div>
						</StepCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={GitPullRequest}>
						Submitting Pull Requests
					</InfoCard>
					<div className="space-y-8">
						<div className="bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-1">
							<div className="grid divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 md:grid-cols-2">
								<div className="p-6">
									<div className="flex items-center gap-2 mb-4">
										<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-sm font-mono">
											1
										</div>
										<h4 className="font-medium">Pre-Submission Checks</h4>
									</div>
									<p className="text-sm text-zinc-500 mb-4">
										Run these commands to ensure CI will pass.
									</p>
									<InfoCard
										variant="code"
										code={`pnpm format
pnpm lint
pnpm typecheck
pnpm build`}
									/>
								</div>
								<div className="p-6">
									<div className="flex items-center gap-2 mb-4">
										<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-sm font-mono">
											2
										</div>
										<h4 className="font-medium">Push & Open PR</h4>
									</div>
									<p className="text-sm text-zinc-500 mb-4">
										Push your changes and open a request on GitHub.
									</p>
									<InfoCard
										variant="code"
										code={`git add .
git commit -m "feat: add amazing feature"
git push origin feature/your-feature-name`}
									/>
								</div>
							</div>
						</div>

						<div className="p-4 rounded-lg bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 flex gap-3">
							<AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
							<div className="text-sm text-blue-700 dark:text-blue-300">
								<p className="font-medium mb-1">PR Checklist</p>
								<ul className="list-disc list-inside opacity-90 space-y-1">
									<li>Describe your changes clearly in the PR description.</li>
									<li>Reference any related issues (e.g., "Fixes #123").</li>
									<li>Wait for review and address any feedback promptly.</li>
								</ul>
							</div>
						</div>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={GitMerge}>
						Commit Convention
					</InfoCard>
					<p className="mb-6 text-zinc-600 dark:text-zinc-400">
						We follow the Conventional Commits specification. This helps us
						generate changelogs automatically.
					</p>
					<div className="grid gap-4">
						<InfoCard
							variant="code"
							filename="Example Commits"
							code={`feat: add new feature
fix: resolve bug in widget loading
docs: update installation guide
refactor: improve code structure
chore: update dependencies`}
						/>
					</div>
				</section>

				<ContributingCommunitySection />
			</div>
		</DocLayout>
	);
};
