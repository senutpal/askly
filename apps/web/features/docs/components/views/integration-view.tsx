import {
	CheckCircle2,
	Cpu,
	Globe,
	Layers,
	Layout,
	Maximize,
	MessageSquare,
	MousePointerClick,
	Settings,
	Smartphone,
	Zap,
} from "lucide-react";
import Link from "next/link";
import { codeExamples } from "../../config/content";
import { FeatureCard, InfoCard, NoticeCard } from "../cards";
import { DocLayout } from "../doc-layout";
import { IntegrationFrameworksSection } from "./integration-frameworks-section";

export const IntegrationView = () => {
	return (
		<DocLayout
			title="Widget Integration"
			description="Embed the Askly chat widget on any website with a simple script tag or programmatic API."
		>
			<div className="space-y-24">
				<section>
					<InfoCard variant="heading" icon={Globe}>
						Basic Integration
					</InfoCard>
					<p className="text-zinc-600 dark:text-zinc-400 mb-6 leading-relaxed">
						The easiest way to add Askly to your website is with a single script
						tag. Add this to your HTML before the closing{" "}
						<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono">
							&lt;/body&gt;
						</code>{" "}
						tag.
					</p>

					<InfoCard variant="code" code={codeExamples.embedBasic} />

					<div className="mt-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 overflow-hidden">
						<div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20 flex items-center gap-2">
							<Settings className="w-4 h-4 text-zinc-500" />
							<h3 className="font-medium text-sm text-zinc-900 dark:text-zinc-200">
								Configuration Attributes
							</h3>
						</div>
						<div>
							<FeatureCard
								variant="config-row"
								label="src"
								desc="URL to your deployed embed script."
							/>
							<FeatureCard
								variant="config-row"
								label="data-organization-id"
								desc="Your unique Clerk organization ID. Required to connect the widget to your organization."
							/>
							<FeatureCard
								variant="config-row"
								label="data-position"
								desc="Controls where the widget appears on the screen. Defaults to bottom-right."
							/>
						</div>
					</div>

					<div className="mt-6">
						<NoticeCard
							variant="alert"
							tone="info"
							title="Finding Your Organization ID"
						>
							Go to your Askly dashboard, then navigate to{" "}
							<strong>Configurations → Integrations</strong>. Copy the
							Organization ID shown there to connect the widget to your
							knowledge base.
						</NoticeCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Cpu}>
						Programmatic Control
					</InfoCard>
					<p className="text-zinc-600 dark:text-zinc-400 mb-6">
						Once the script is loaded, you can control the widget
						programmatically using the global window object.
					</p>

					<InfoCard variant="code" code={codeExamples.programmaticControl} />

					<div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
						<InfoCard
							variant="method"
							name="init(config)"
							desc="Initialize or re-initialize with new settings. Accepts organizationId and position."
						/>
						<InfoCard
							variant="method"
							name="show()"
							desc="Manually opens the chat widget interface."
						/>
						<InfoCard
							variant="method"
							name="hide()"
							desc="Minimizes or closes the chat widget interface."
						/>
						<InfoCard
							variant="method"
							name="destroy()"
							desc="Completely removes the widget from the DOM and cleans up event listeners."
						/>
					</div>
				</section>

				<IntegrationFrameworksSection />

				<section>
					<InfoCard variant="heading" icon={Layout}>
						Positioning
					</InfoCard>
					<p className="text-zinc-600 dark:text-zinc-400 mb-6">
						Control the widget placement using the{" "}
						<code className="px-1.5 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded text-sm font-mono">
							data-position
						</code>{" "}
						attribute.
					</p>

					<div className="grid md:grid-cols-2 gap-6">
						<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
							<div className="flex items-center gap-2 mb-3">
								<Maximize className="w-5 h-5 text-zinc-500 rotate-90" />
								<h4 className="font-medium text-zinc-900 dark:text-white">
									Bottom Right
								</h4>
								<span className="text-xs bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 px-2 py-0.5 rounded-full">
									Default
								</span>
							</div>
							<p className="text-sm text-zinc-500 mb-4">
								Standard placement. Recommended for most websites to align with
								common user patterns.
							</p>
							<code className="text-xs bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 px-2 py-1 rounded text-zinc-600 dark:text-zinc-400">
								data-position="bottom-right"
							</code>
						</div>

						<div className="p-6 rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:bg-zinc-900/20 dark:border-zinc-800">
							<div className="flex items-center gap-2 mb-3">
								<Maximize className="w-5 h-5 text-zinc-500" />
								<h4 className="font-medium text-zinc-900 dark:text-white">
									Bottom Left
								</h4>
							</div>
							<p className="text-sm text-zinc-500 mb-4">
								Alternative placement. Useful if you have back-to-top buttons or
								other FABs on the right.
							</p>
							<code className="text-xs bg-white dark:bg-black border border-zinc-200 dark:border-zinc-800 px-2 py-1 rounded text-zinc-600 dark:text-zinc-400">
								data-position="bottom-left"
							</code>
						</div>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={CheckCircle2}>
						Testing Integration
					</InfoCard>
					<div className="bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-1">
						<div className="grid divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 md:grid-cols-2 lg:grid-cols-4">
							{[
								{
									title: "Widget Load",
									desc: "Reload page to confirm the button appears in the configured position.",
								},
								{
									title: "Open Interface",
									desc: "Click the launcher. Ensure the chat window opens smoothly.",
								},
								{
									title: "AI Response",
									desc: "Send a test message. Verify the AI answers from your knowledge base.",
								},
								{
									title: "Dashboard",
									desc: "Check your Askly dashboard logs to see the conversation recorded.",
								},
							].map((step, idx) => (
								<div key={step.title} className="p-6">
									<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center mb-4 text-sm font-medium text-zinc-600 dark:text-zinc-300">
										{idx + 1}
									</div>
									<h4 className="font-medium text-zinc-900 dark:text-white mb-2">
										{step.title}
									</h4>
									<p className="text-sm text-zinc-500 leading-relaxed">
										{step.desc}
									</p>
								</div>
							))}
						</div>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Layers}>
						Best Practices
					</InfoCard>
					<div className="grid sm:grid-cols-2 gap-4">
						{[
							{
								text: "Load script asynchronously to avoid blocking UI",
								icon: Zap,
							},
							{
								text: "Test on mobile devices for responsiveness",
								icon: Smartphone,
							},
							{ text: "Include on all pages needing support", icon: Globe },
							{
								text: "Monitor analytics for engagement stats",
								icon: MousePointerClick,
							},
						].map((item) => (
							<div
								key={item.text}
								className="flex items-start gap-3 p-4 rounded-lg border border-green-200/50 bg-green-50/30 dark:border-green-900/30 dark:bg-green-900/10"
							>
								<item.icon className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" />
								<p className="text-sm text-zinc-700 dark:text-zinc-300">
									{item.text}
								</p>
							</div>
						))}
					</div>
				</section>

				<div className="pt-8 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-sm text-zinc-500">
					<p>Having issues with the widget?</p>
					<Link
						href="/docs/troubleshooting"
						className="flex items-center gap-2 hover:text-zinc-900 dark:hover:text-white transition-colors"
					>
						<MessageSquare className="w-4 h-4" />
						View Troubleshooting Guide
					</Link>
				</div>
			</div>
		</DocLayout>
	);
};
