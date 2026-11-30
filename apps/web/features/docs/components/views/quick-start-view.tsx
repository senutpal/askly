import type { LucideIcon } from "lucide-react";
import {
	AlertCircle,
	CheckCircle2,
	Code2,
	Cpu,
	Database,
	Key,
	Layout,
	MessageSquare,
	Rocket,
	Server,
	Terminal,
} from "lucide-react";
import Link from "next/link";
import { codeExamples } from "../../config/content";
import { FeatureCard, InfoCard, LinkCard, StepCard } from "../cards";
import { DocLayout } from "../doc-layout";

export const QuickStartView = () => {
	return (
		<DocLayout
			title="Quick Start"
			description="Get your AI support agent running locally in under 5 minutes. Follow this guide to set up your development environment"
		>
			<div className="space-y-24">
				<section>
					<InfoCard variant="heading" icon={Terminal}>
						System Requirements
					</InfoCard>
					<div className="grid md:grid-cols-2 gap-6">
						<FeatureCard
							variant="prereq"
							title="Environment"
							icon={Cpu}
							items={[
								{
									label: "Node.js",
									sub: "Version 20.0.0 or higher",
									href: "https://nodejs.org",
								},
								{
									label: "pnpm",
									sub: "Version 10.4.1+ (Preferred)",
									href: "https://pnpm.io",
								},
								{
									label: "Git",
									sub: "Latest version",
									href: "https://git-scm.com",
								},
							]}
						/>
						<FeatureCard
							variant="prereq"
							title="Services & Keys"
							icon={Key}
							items={[
								{
									label: "Clerk",
									sub: "Authentication provider",
									href: "https://clerk.com",
								},
								{
									label: "Convex",
									sub: "Real-time backend",
									href: "https://convex.dev",
								},
								{ label: "Vapi & Gemini", sub: "Voice & LLM Intelligence" },
							]}
						/>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Code2}>
						Installation
					</InfoCard>
					<div className="mt-8">
						<StepCard variant="timeline" number="01" title="Clone Repository">
							<p className="mb-4">
								Start by cloning the monorepo to your local machine.
							</p>
							<InfoCard
								variant="code"
								code={codeExamples.installCommands.clone}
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
								for workspace management. This will install packages across all
								applications.
							</p>
							<InfoCard
								variant="code"
								code={codeExamples.installCommands.install}
							/>
							<div className="mt-4 p-4 rounded-lg bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 flex gap-3">
								<AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
								<p className="text-sm text-blue-700 dark:text-blue-300">
									First installation may take a moment to cache dependencies.
								</p>
							</div>
						</StepCard>

						<StepCard variant="timeline" number="03" title="Initialize Backend">
							<p className="mb-4">
								Spin up your Convex deployment. This automatically generates
								your database schema and creates the necessary{" "}
								<code className="text-xs">.env</code> configurations.
							</p>
							<InfoCard
								variant="code"
								code={codeExamples.installCommands.setupBackend}
							/>
						</StepCard>

						<StepCard
							variant="timeline"
							number="04"
							title="Environment Variables"
						>
							<p className="mb-4">
								Critical step. Create{" "}
								<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono">
									.env.local
								</code>{" "}
								files in each application package. Refer to the{" "}
								<Link
									href="/docs/setup"
									className="underline underline-offset-4 decoration-zinc-400 hover:decoration-blue-500 transition-colors"
								>
									Configuration Guide
								</Link>{" "}
								for the complete list of keys.
							</p>
						</StepCard>

						<StepCard
							variant="timeline"
							number="05"
							title="Launch Development Server"
						>
							<p className="mb-4">
								Start the turbo pipeline. This boots up the Dashboard, Widget,
								and Embed script simultaneously.
							</p>
							<InfoCard
								variant="code"
								code={codeExamples.installCommands.dev}
							/>

							<div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
								{[
									{ name: "Dashboard", port: "3000" },
									{ name: "Chat Widget", port: "3001" },
									{ name: "Embed Script", port: "3002" },
								].map((service) => (
									<div
										key={service.port}
										className="flex items-center justify-between p-3 rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
									>
										<span className="text-sm font-medium">{service.name}</span>
										<span className="text-xs font-mono text-zinc-500">
											:{service.port}
										</span>
									</div>
								))}
							</div>
						</StepCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={CheckCircle2}>
						Verify Integrity
					</InfoCard>
					<div className="bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-1">
						<div className="grid divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 md:grid-cols-3">
							<div className="p-6">
								<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center mb-4">
									1
								</div>
								<h4 className="font-medium mb-2">Access Dashboard</h4>
								<p className="text-sm text-zinc-500">
									Visit localhost:3000. You should see the landing page.
								</p>
							</div>
							<div className="p-6">
								<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center mb-4">
									2
								</div>
								<h4 className="font-medium mb-2">Create Organization</h4>
								<p className="text-sm text-zinc-500">
									Complete the onboarding flow to set up your workspace.
								</p>
							</div>
							<div className="p-6">
								<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center mb-4">
									3
								</div>
								<h4 className="font-medium mb-2">Test Chat</h4>
								<p className="text-sm text-zinc-500">
									Ensure the AI responds in the preview window.
								</p>
							</div>
						</div>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Rocket}>
						Next Steps
					</InfoCard>
					<div className="grid md:grid-cols-2 gap-4">
						<LinkCard
							variant="action"
							title="Customization"
							desc="Configure brand colors, greetings, and widget behavior."
							href="/docs/customization"
							icon={Layout}
						/>
						<LinkCard
							variant="action"
							title="Knowledge Base"
							desc="Upload PDFs and text to train your specific AI model."
							href="/docs/usage-guide"
							icon={Database}
						/>
						<LinkCard
							variant="action"
							title="Embed Widget"
							desc="Get the script tag to drop Askly into your main site."
							href="/docs/integration"
							icon={Code2}
						/>
						<LinkCard
							variant="action"
							title="Deployment"
							desc="Best practices for deploying to Vercel or Netlify."
							href="/docs/deployment"
							icon={Server}
						/>
					</div>
				</section>

				<div className="mt-20 pt-8 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-sm text-zinc-500">
					<p>Stuck? We're here to help.</p>
					<Link
						href="/docs/troubleshooting"
						className="flex items-center gap-2 hover:text-zinc-900 dark:hover:text-white transition-colors"
					>
						<MessageSquare className="w-4 h-4" />
						Troubleshooting Guide
					</Link>
				</div>
			</div>
		</DocLayout>
	);
};
