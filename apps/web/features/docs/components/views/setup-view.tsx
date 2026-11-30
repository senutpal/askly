import { Layout, MessageSquare, Server, ShieldAlert } from "lucide-react";
import { envExamples } from "../../config/content";
import { InfoCard } from "../cards";
import { DocLayout } from "../doc-layout";
import { SetupClerkConvexSection } from "./setup-clerk-convex-section";
import { SetupEmbedSection } from "./setup-embed-section";

export const SetupView = () => {
	return (
		<DocLayout
			title="Setup & Configuration"
			description="Detailed configuration and environment setup guide for all Askly application services."
		>
			<div className="space-y-16">
				<section>
					<p className="text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
						Askly operates as a monorepo requiring specific environment
						variables for each application. Ensure these are configured
						correctly to enable communication between the dashboard, widget, and
						backend services.
					</p>
				</section>

				<section>
					<InfoCard variant="heading" icon={Layout}>
						Web Dashboard
					</InfoCard>
					<p className="mb-4 text-zinc-600 dark:text-zinc-400">
						Create{" "}
						<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono">
							apps/web/.env.local
						</code>{" "}
						with the following variables:
					</p>
					<InfoCard
						variant="code"
						code={envExamples.web}
						filename="apps/web/.env.local"
					/>

					<div className="grid md:grid-cols-2 gap-6 mt-6">
						<InfoCard
							variant="config"
							title="Clerk Authentication"
							items={[
								{
									key: "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
									desc: "Found in Clerk Dashboard → API Keys.",
								},
								{
									key: "CLERK_SECRET_KEY",
									desc: "Secret key from the same page. Keep this private.",
								},
							]}
						/>
						<InfoCard
							variant="config"
							title="Convex Database"
							items={[
								{
									key: "NEXT_PUBLIC_CONVEX_URL",
									desc: "Your deployment URL from the Convex dashboard.",
								},
								{
									key: "CONVEX_DEPLOYMENT",
									desc: "The deployment name generated during setup.",
								},
								{
									key: "CONVEX_DEPLOY_KEY",
									desc: "Optional deploy key for CI and production.",
								},
							]}
						/>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={MessageSquare}>
						Chat Widget
					</InfoCard>
					<p className="mb-4 text-zinc-600 dark:text-zinc-400">
						Create{" "}
						<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono">
							apps/widget/.env.local
						</code>
						:
					</p>
					<InfoCard
						variant="code"
						code={envExamples.widget}
						filename="apps/widget/.env.local"
					/>

					<p className="mt-4 text-sm text-zinc-500">
						Vapi credentials are configured in Settings → Plugins → Vapi, not in
						environment files. Private keys are never exposed to the widget.
					</p>
				</section>

				<SetupEmbedSection />

				<section>
					<InfoCard variant="heading" icon={Server}>
						Backend & Intelligence
					</InfoCard>
					<p className="mb-4 text-zinc-600 dark:text-zinc-400">
						Create{" "}
						<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono">
							packages/backend/convex/.env
						</code>
						:
					</p>
					<InfoCard
						variant="code"
						code={envExamples.backend}
						filename="packages/backend/convex/.env"
					/>

					<div className="grid md:grid-cols-2 gap-6 mt-6">
						<InfoCard
							variant="config"
							title="AI Providers"
							items={[
								{
									key: "GOOGLE_GENERATIVE_AI_API_KEY",
									desc: (
										<span>
											Get your key from{" "}
											<a
												href="https://aistudio.google.com"
												className="text-blue-600 hover:underline"
											>
												Google AI Studio
											</a>
											.
										</span>
									),
								},
							]}
						/>
						<InfoCard
							variant="config"
							title="Clerk & Security"
							items={[
								{
									key: "CLERK_JWT_ISSUER_DOMAIN",
									desc: "Clerk JWT issuer domain used by Convex auth.",
								},
								{
									key: "MASTER_KEY",
									desc: "32+ char random string used for internal encryption.",
								},
							]}
						/>
					</div>
				</section>

				<section>
					<div className="rounded-xl border border-amber-200 bg-amber-50/50 dark:bg-amber-900/10 dark:border-amber-900/30 p-6">
						<div className="flex items-start gap-4">
							<ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-500 shrink-0 mt-1" />
							<div>
								<h3 className="text-lg font-medium text-amber-900 dark:text-amber-200 mb-2">
									Security Requirements
								</h3>
								<ul className="space-y-2 text-sm text-amber-800 dark:text-amber-400/80">
									<li className="flex items-center gap-2">
										<span className="w-1 h-1 rounded-full bg-amber-500" />
										Never commit .env files to version control.
									</li>
									<li className="flex items-center gap-2">
										<span className="w-1 h-1 rounded-full bg-amber-500" />
										Use distinct API keys for development vs. production
										environments.
									</li>
									<li className="flex items-center gap-2">
										<span className="w-1 h-1 rounded-full bg-amber-500" />
										Ensure your{" "}
										<code className="font-mono text-xs">MASTER_KEY</code> is a
										cryptographically secure random string.
									</li>
								</ul>
							</div>
						</div>
					</div>
				</section>
				<SetupClerkConvexSection />
			</div>
		</DocLayout>
	);
};
