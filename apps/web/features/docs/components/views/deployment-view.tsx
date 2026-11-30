"use client";

import {
	Check,
	FileCode,
	GitBranch,
	Globe,
	Server,
	Settings,
	ShieldCheck,
} from "lucide-react";
import { DocLayout } from "../doc-layout";
import { Callout } from "../shared/callout";
import { ChecklistCard } from "../shared/checklist-card";
import { SectionHeading } from "../shared/section-heading";
import { DeploymentPipelineSection } from "./deployment-pipeline-section";

export const DeploymentView = () => {
	return (
		<DocLayout
			title="Deployment"
			description="Deploy Askly to production with Vercel and Convex. A step-by-step guide to going live."
		>
			<div className="space-y-24">
				<section>
					<p className="text-lg text-zinc-600 dark:text-zinc-400 mb-6 leading-relaxed">
						This guide covers deploying all Askly applications to production. We
						recommend using Vercel for Next.js apps due to seamless integration,
						but you can use any hosting platform that supports Next.js.
					</p>

					<Callout variant="info">
						<strong>Deployment Order:</strong> Always deploy the Convex backend
						first, then the web apps. This ensures database and API endpoints
						are available when apps start.
					</Callout>
				</section>

				<DeploymentPipelineSection />

				<section>
					<SectionHeading icon={ShieldCheck}>
						Post-Deployment Verification
					</SectionHeading>
					<div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
						{[
							{
								title: "Clerk Config",
								desc: "Add production URLs to allowed origins",
								icon: Settings,
							},
							{
								title: "Test Auth",
								desc: "Verify sign up & organization creation",
								icon: Check,
							},
							{
								title: "Custom Domain",
								desc: "Set up branded domains in Vercel",
								icon: Globe,
							},
							{
								title: "Monitoring",
								desc: "Check Vercel Analytics for errors",
								icon: Server,
							},
						].map((item) => (
							<div
								key={item.title}
								className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20"
							>
								<item.icon className="w-5 h-5 text-zinc-400 mb-3" />
								<h4 className="font-medium text-sm text-zinc-900 dark:text-white mb-1">
									{item.title}
								</h4>
								<p className="text-xs text-zinc-500">{item.desc}</p>
							</div>
						))}
					</div>
				</section>

				<section>
					<SectionHeading icon={FileCode}>
						Environment Variables Checklist
					</SectionHeading>
					<p className="mb-8 text-zinc-600 dark:text-zinc-400">
						Ensure these keys are present in your production configuration.
					</p>
					<div className="grid md:grid-cols-3 gap-6">
						<ChecklistCard
							title="Web Dashboard"
							items={[
								"NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
								"CLERK_SECRET_KEY",
								"NEXT_PUBLIC_CONVEX_URL",
								"CONVEX_DEPLOYMENT",
								"CONVEX_DEPLOY_KEY",
							]}
						/>
						<ChecklistCard
							title="Widget App"
							items={["NEXT_PUBLIC_CONVEX_URL"]}
						/>
						<ChecklistCard
							title="Convex Backend"
							items={[
								"CLERK_JWT_ISSUER_DOMAIN",
								"CLERK_SECRET_KEY",
								"MASTER_KEY",
								"GOOGLE_GENERATIVE_AI_API_KEY",
								"CONVEX_DEPLOY_KEY",
							]}
						/>
					</div>
				</section>

				<section>
					<SectionHeading icon={GitBranch}>
						Continuous Deployment
					</SectionHeading>
					<div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/20">
						<div className="flex flex-col md:flex-row gap-8">
							<div className="flex-1">
								<h4 className="font-medium text-zinc-900 dark:text-white mb-4">
									Automated Builds
								</h4>
								<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
									Connect your Git repository to Vercel for automatic
									deployments on push.
								</p>
								<div className="space-y-4">
									<div className="flex gap-4">
										<div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-xs font-mono shrink-0">
											1
										</div>
										<p className="text-sm text-zinc-600 dark:text-zinc-400">
											Import repository in Vercel Dashboard
										</p>
									</div>
									<div className="flex gap-4">
										<div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-xs font-mono shrink-0">
											2
										</div>
										<div>
											<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-1">
												Configure Build Settings
											</p>
											<div className="flex gap-2 text-xs font-mono text-zinc-500">
												<span className="bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
													Framework: Next.js
												</span>
												<span className="bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
													Command: pnpm build
												</span>
											</div>
										</div>
									</div>
								</div>
							</div>
							<div className="flex-1 bg-zinc-50 dark:bg-black/20 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800/50 flex items-center justify-center">
								<div className="text-center">
									<div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 mb-3">
										<GitBranch className="w-6 h-6" />
									</div>
									<p className="text-sm font-medium text-zinc-900 dark:text-white">
										Git Integration
									</p>
									<p className="text-xs text-zinc-500 mt-1">
										Push to main → Auto Deploy
									</p>
								</div>
							</div>
						</div>
					</div>
				</section>
			</div>
		</DocLayout>
	);
};
