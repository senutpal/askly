"use client";

import { Database, Lock, Settings, Terminal } from "lucide-react";
import { InfoCard, StepCard } from "../cards";

export const SetupClerkConvexSection = () => (
	<>
		<section>
			<InfoCard variant="heading" icon={Lock}>
				Clerk Authentication Setup
			</InfoCard>
			<div className="mt-8">
				<StepCard variant="timeline" number="01" title="Create Application">
					Go to{" "}
					<a href="https://clerk.com" className="text-blue-600 hover:underline">
						clerk.com
					</a>
					, create a new application, and select your preferred social login
					providers.
				</StepCard>

				<StepCard variant="timeline" number="02" title="Enable Organizations">
					Navigate to the <strong>Organizations</strong> tab in the Clerk
					sidebar and toggle the feature on. This is required for multi-tenancy
					support.
				</StepCard>

				<StepCard variant="timeline" number="03" title="Configure Callbacks">
					Add the following URLs to your allowed callback list in the Clerk
					dashboard:
					<ul className="mt-2 space-y-1 font-mono text-xs text-zinc-500">
						<li>http://localhost:3000</li>
						<li>http://localhost:3001</li>
					</ul>
				</StepCard>

				<StepCard variant="timeline" number="04" title="Retrieve Keys">
					Copy the{" "}
					<code className="text-xs bg-zinc-100 dark:bg-zinc-800 px-1 rounded">
						NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
					</code>{" "}
					and{" "}
					<code className="text-xs bg-zinc-100 dark:bg-zinc-800 px-1 rounded">
						CLERK_SECRET_KEY
					</code>{" "}
					into your environment files.
				</StepCard>
			</div>
		</section>

		<section>
			<InfoCard variant="heading" icon={Database}>
				Convex Setup
			</InfoCard>
			<div className="grid md:grid-cols-2 gap-6 mt-6">
				<div className="p-6 rounded-2xl border border-zinc-200 bg-white dark:bg-zinc-900/40 dark:border-zinc-800">
					<div className="flex items-center gap-2 mb-4">
						<Terminal className="w-5 h-5 text-zinc-900 dark:text-white" />
						<h3 className="font-medium text-zinc-900 dark:text-white">
							Automated Setup
						</h3>
					</div>
					<p className="text-sm text-zinc-500 mb-4">
						Run the setup script to automatically create your project and
						configure schemas.
					</p>
					<div className="bg-zinc-950 rounded-lg p-3 border border-zinc-800">
						<code className="text-xs font-mono text-zinc-300">
							cd packages/backend
							<br />
							pnpm run setup
						</code>
					</div>
				</div>

				<div className="p-6 rounded-2xl border border-zinc-200 bg-white dark:bg-zinc-900/40 dark:border-zinc-800">
					<div className="flex items-center gap-2 mb-4">
						<Settings className="w-5 h-5 text-zinc-900 dark:text-white" />
						<h3 className="font-medium text-zinc-900 dark:text-white">
							Manual Config
						</h3>
					</div>
					<ul className="space-y-2 text-sm text-zinc-500">
						<li>
							1. Create project at{" "}
							<a
								href="https://convex.dev"
								className="text-blue-600 hover:underline"
							>
								convex.dev
							</a>
						</li>
						<li>2. Copy Deployment URL to env files</li>
						<li>
							3. Run{" "}
							<code className="text-xs bg-zinc-100 dark:bg-zinc-800 px-1 rounded">
								npx convex dev
							</code>{" "}
							to sync
						</li>
					</ul>
				</div>
			</div>
		</section>
	</>
);
