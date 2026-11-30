import { Cloud, Database, Globe, Terminal } from "lucide-react";
import { Callout } from "../shared/callout";
import { EnhancedCodeBlock } from "../shared/enhanced-code-block";
import { SectionHeading } from "../shared/section-heading";
import { StepItem } from "../shared/step-item";

export const DeploymentPipelineSection = () => (
	<section>
		<SectionHeading icon={Terminal}>Deployment Pipeline</SectionHeading>
		<div className="mt-8">
			<StepItem number="01" title="Deploy Convex Backend">
				<p className="mb-4">
					The Convex backend must be deployed first as all other apps depend on
					it.
				</p>
				<EnhancedCodeBlock
					code={`cd packages/backend\nnpx convex deploy`}
					filename="Terminal"
				/>

				<div className="grid gap-4 mt-6">
					<div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900/50">
						<h4 className="font-medium text-sm mb-2 text-zinc-900 dark:text-zinc-100">
							What This Does
						</h4>
						<ul className="space-y-2 text-sm text-zinc-500">
							<li className="flex items-center gap-2">
								<div className="w-1 h-1 rounded-full bg-zinc-400" />
								Deploys all functions to Convex cloud
							</li>
							<li className="flex items-center gap-2">
								<div className="w-1 h-1 rounded-full bg-zinc-400" />
								Updates database schema in production
							</li>
							<li className="flex items-center gap-2">
								<div className="w-1 h-1 rounded-full bg-zinc-400" />
								Generates production deployment URL
							</li>
						</ul>
					</div>

					<Callout variant="warning">
						<strong>Critical:</strong> Ensure all environment variables are set
						in{" "}
						<code className="px-1 py-0.5 bg-black/5 dark:bg-white/10 rounded font-mono text-xs">
							packages/backend/convex/.env
						</code>{" "}
						before deploying.
					</Callout>

					<p className="text-sm text-zinc-500 mt-2">
						After deployment, copy the production URL (e.g.,{" "}
						<span className="font-mono text-zinc-700 dark:text-zinc-300">
							https://your-project.convex.cloud
						</span>
						) and update it in all app .env files.
					</p>
				</div>
			</StepItem>

			<StepItem number="02" title="Deploy Web Dashboard">
				<p className="mb-4">
					We recommend Vercel for the main application dashboard.
				</p>

				<div className="space-y-6">
					<div className="space-y-2">
						<div className="flex items-center gap-2 text-sm font-medium text-zinc-900 dark:text-white">
							<span className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-xs">
								1
							</span>
							Install Vercel CLI & Deploy
						</div>
						<EnhancedCodeBlock
							code={`pnpm add -g vercel\ncd apps/web\nvercel --prod`}
							filename="Terminal"
						/>
					</div>

					<div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl">
						<h4 className="font-medium text-sm mb-3 text-zinc-900 dark:text-zinc-100">
							Configure Vercel Environment
						</h4>
						<p className="text-sm text-zinc-500 mb-3">
							Add these variables in your Vercel Project Settings:
						</p>
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
							{[
								"NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
								"CLERK_SECRET_KEY",
								"NEXT_PUBLIC_CONVEX_URL",
								"CONVEX_DEPLOYMENT",
								"CONVEX_DEPLOY_KEY",
							].map((v) => (
								<code
									key={v}
									className="text-xs bg-zinc-100 dark:bg-zinc-800 p-2 rounded block"
								>
									{v}
								</code>
							))}
						</div>
					</div>

					<p className="text-sm text-zinc-500">
						<span className="font-medium text-zinc-900 dark:text-zinc-200">
							Note:
						</span>{" "}
						Don't forget to add your production domain to the allowed callback
						URLs in your Clerk Dashboard.
					</p>
				</div>
			</StepItem>

			<StepItem number="03" title="Deploy Widget">
				<p className="mb-4">Deploy the standalone widget application.</p>
				<EnhancedCodeBlock
					code={`cd apps/widget\nvercel --prod`}
					filename="Terminal"
				/>

				<div className="mt-4 p-4 bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-xl">
					<div className="flex items-start gap-3">
						<Globe className="w-5 h-5 text-blue-500 mt-0.5" />
						<div>
							<h4 className="font-medium text-sm text-zinc-900 dark:text-white">
								Cross-Referencing URLs
							</h4>
							<p className="text-sm text-zinc-500 mt-1">
								Once deployed, copy the widget URL (e.g.,{" "}
								<code className="text-xs">https://widget.yourdomain.com</code>)
								and set <code className="text-xs">VITE_WIDGET_URL</code> in the
								Embed app environment.
							</p>
						</div>
					</div>
				</div>
			</StepItem>

			<StepItem number="04" title="Deploy Embed Script">
				<p className="mb-4">
					The embed script is the bridge between your client's website and the
					Askly widget.
				</p>

				<div className="grid md:grid-cols-2 gap-6">
					<div className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800">
						<h4 className="font-medium text-sm mb-2 flex items-center gap-2">
							<Cloud className="w-4 h-4" /> Option A: Vercel
						</h4>
						<p className="text-xs text-zinc-500 mb-3">
							Simplest method. Deploys as a static asset.
						</p>
						<code className="text-xs bg-zinc-100 dark:bg-zinc-800 p-2 rounded block mb-2">
							cd apps/embed
						</code>
						<code className="text-xs bg-zinc-100 dark:bg-zinc-800 p-2 rounded block">
							vercel --prod
						</code>
					</div>

					<div className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800">
						<h4 className="font-medium text-sm mb-2 flex items-center gap-2">
							<Database className="w-4 h-4" /> Option B: CDN
						</h4>
						<p className="text-xs text-zinc-500 mb-3">
							For high-traffic production use (S3, Cloudflare).
						</p>
						<code className="text-xs bg-zinc-100 dark:bg-zinc-800 p-2 rounded block mb-2">
							pnpm build
						</code>
						<p className="text-xs text-zinc-400 mt-2">
							Upload <code className="text-zinc-300">dist/widget.js</code> to
							your bucket.
						</p>
					</div>
				</div>
			</StepItem>
		</div>
	</section>
);
