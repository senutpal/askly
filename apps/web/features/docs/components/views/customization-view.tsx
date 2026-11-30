import {
	Building,
	Code2,
	Database,
	FileText,
	Globe,
	Info,
	LayoutTemplate,
	MessageSquare,
	Move,
	PlayCircle,
	Settings,
	Shield,
	Users,
	Zap,
} from "lucide-react";
import { InfoCard, NoticeCard, StepCard } from "../cards";
import { DocLayout } from "../doc-layout";
import { CustomizationVoiceSection } from "./customization-voice-section";

export const CustomizationView = () => {
	return (
		<DocLayout
			title="Customization"
			description="Configure appearance, behavior, and intelligence settings to match your brand and requirements."
		>
			<div className="space-y-24">
				<section>
					<InfoCard variant="heading" icon={Settings}>
						Widget Settings
					</InfoCard>
					<p className="text-zinc-600 dark:text-zinc-400 leading-relaxed mb-6">
						Customize your Askly widget directly from the dashboard. These
						settings allow you to align the visual identity and interaction
						model with your organization's brand. Navigate to{" "}
						<strong>Customization</strong> in your dashboard sidebar to access
						these controls.
					</p>
				</section>

				<section>
					<InfoCard variant="heading" icon={MessageSquare}>
						Greeting Message
					</InfoCard>
					<div className="grid gap-6">
						<InfoCard variant="detail" title="Configuration" icon={Info}>
							<p className="mb-4">
								The first message users see when they open the widget. Make it
								welcoming, concise, and indicative of the bot's capabilities.
							</p>
							<div className="space-y-3 mt-6">
								<h5 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
									Examples
								</h5>
								<div className="p-3 rounded bg-white dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-sm italic">
									"Hi! I am here to help answer your questions about our
									products. What would you like to know?"
								</div>
								<div className="p-3 rounded bg-white dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-sm italic">
									"Welcome to support. Ask me anything about our policies,
									processes, or FAQs."
								</div>
							</div>

							<NoticeCard variant="alert" tone="tip">
								Keep it concise (1-2 sentences) and clearly indicate what topics
								the AI is trained on.
							</NoticeCard>
						</InfoCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Zap}>
						Quick Suggestions
					</InfoCard>
					<div className="grid md:grid-cols-2 gap-6">
						<div>
							<p className="text-zinc-600 dark:text-zinc-400 mb-6">
								Pre-defined question buttons that appear in the chat interface.
								These are effective for guiding users toward high-value or
								commonly requested information.
							</p>
							<ul className="space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									Configure up to 3 unique suggestions
								</li>
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									Suggestions appear as pill-shaped buttons
								</li>
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									Triggers instant response when clicked
								</li>
							</ul>
						</div>

						<div className="space-y-3">
							<div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800">
								<h4 className="text-sm font-medium mb-3 text-zinc-900 dark:text-white">
									Common Patterns
								</h4>
								<div className="flex flex-wrap gap-2">
									<span className="px-3 py-1.5 text-xs rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
										Where can I find the handbook?
									</span>
									<span className="px-3 py-1.5 text-xs rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
										How do I pay fees?
									</span>
									<span className="px-3 py-1.5 text-xs rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
										Library location
									</span>
								</div>
							</div>
							<NoticeCard variant="alert" tone="tip">
								Use your analytics dashboard to identify top queries and convert
								them into suggestions.
							</NoticeCard>
						</div>
					</div>
				</section>

				<CustomizationVoiceSection />

				<section>
					<InfoCard variant="heading" icon={Database}>
						Knowledge Base
					</InfoCard>
					<p className="text-zinc-600 dark:text-zinc-400 mb-6">
						The intelligence of your AI relies on the data you provide. We
						support two primary methods of ingestion.
					</p>
					<div className="grid md:grid-cols-2 gap-6">
						<InfoCard variant="detail" title="File Uploads" icon={FileText}>
							<p className="mb-4">
								Upload static documents such as product guides, policies, and
								FAQs.
							</p>
							<ul className="space-y-2 text-sm text-zinc-500">
								<li>• Product Brochures</li>
								<li>• Office Locations</li>
								<li>• Policy Documents</li>
							</ul>
						</InfoCard>

						<InfoCard variant="detail" title="Web Crawling" icon={Globe}>
							<p className="mb-4">
								Automatically index your public website content. The crawler
								respects standard robots.txt rules.
							</p>
							<ul className="space-y-2 text-sm text-zinc-500">
								<li>• Set crawl depth</li>
								<li>• Select content types</li>
								<li>• Automatic re-indexing</li>
							</ul>
						</InfoCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Building}>
						Organization Settings
					</InfoCard>
					<div className="bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-1">
						<div className="grid divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 md:grid-cols-3">
							<div className="p-6">
								<div className="flex items-center gap-2 mb-3">
									<Building className="w-4 h-4 text-zinc-500" />
									<h4 className="font-medium text-sm">Identity</h4>
								</div>
								<p className="text-sm text-zinc-500">
									Set your organization's name as it appears in the dashboard
									header.
								</p>
							</div>
							<div className="p-6">
								<div className="flex items-center gap-2 mb-3">
									<Users className="w-4 h-4 text-zinc-500" />
									<h4 className="font-medium text-sm">Team</h4>
								</div>
								<p className="text-sm text-zinc-500">
									Invite staff members to manage conversations and view
									analytics.
								</p>
							</div>
							<div className="p-6">
								<div className="flex items-center gap-2 mb-3">
									<Shield className="w-4 h-4 text-zinc-500" />
									<h4 className="font-medium text-sm">Roles</h4>
								</div>
								<p className="text-sm text-zinc-500">
									Utilize Role-Based Access Control (RBAC) for granular
									permissions.
								</p>
							</div>
						</div>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Move}>
						Widget Positioning
					</InfoCard>
					<p className="text-zinc-600 dark:text-zinc-400 mb-6">
						Control the widget's placement on your site using the{" "}
						<code className="text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono">
							data-position
						</code>{" "}
						attribute within your embed script.
					</p>

					<div className="grid md:grid-cols-2 gap-6">
						<div>
							<h4 className="text-sm font-medium mb-2">
								Bottom Right (Default)
							</h4>
							<InfoCard variant="code" code='data-position="bottom-right"' />
						</div>
						<div>
							<h4 className="text-sm font-medium mb-2">Bottom Left</h4>
							<InfoCard variant="code" code='data-position="bottom-left"' />
						</div>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Code2}>
						Advanced Configuration
					</InfoCard>
					<div className="space-y-4">
						<div className="p-6 rounded-xl border border-zinc-200 bg-white dark:bg-zinc-900/40 dark:border-zinc-800">
							<h4 className="font-medium mb-2 flex items-center gap-2">
								<LayoutTemplate className="w-4 h-4 text-zinc-500" />
								Multi-Language Support
							</h4>
							<p className="text-sm text-zinc-500">
								Askly automatically detects the user's input language and
								responds accordingly. The AI supports English, Hindi, and major
								regional Indian languages out of the box without additional
								configuration.
							</p>
						</div>

						<div className="p-6 rounded-xl border border-zinc-200 bg-white dark:bg-zinc-900/40 dark:border-zinc-800">
							<h4 className="font-medium mb-2 flex items-center gap-2">
								<Code2 className="w-4 h-4 text-zinc-500" />
								System Prompts
							</h4>
							<p className="text-sm text-zinc-500 mb-3">
								Developers can modify the core AI personality and instructions
								by editing the backend definitions.
							</p>
							<div className="text-xs font-mono text-zinc-400 bg-zinc-50 dark:bg-zinc-900/50 px-3 py-2 rounded border border-zinc-200 dark:border-zinc-800 w-fit">
								packages/backend/convex/private/chat.ts
							</div>
						</div>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={PlayCircle}>
						Verifying Changes
					</InfoCard>
					<div className="mt-8">
						<StepCard variant="timeline" number="1" title="Save Configuration">
							<p>
								Ensure all changes are saved in the dashboard. Settings are
								propagated instantly to the database.
							</p>
						</StepCard>

						<StepCard variant="timeline" number="2" title="Clear Cache">
							<p>
								If the widget is cached, perform a hard refresh (Cmd+Shift+R) on
								your website to fetch the latest configuration.
							</p>
						</StepCard>

						<StepCard variant="timeline" number="3" title="Functional Test">
							<p>
								Open the widget. Verify the greeting message matches your update
								and that suggestion buttons are responsive.
							</p>
						</StepCard>
					</div>
				</section>
			</div>
		</DocLayout>
	);
};
