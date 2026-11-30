import {
	BarChart3,
	Building2,
	Database,
	FileText,
	Globe,
	Layout,
	MessageSquare,
	Search,
	Settings,
	Zap,
} from "lucide-react";
import { InfoCard, NoticeCard, StepCard } from "../cards";
import { DocLayout } from "../doc-layout";
import { UsageGuideTeamSection } from "./usage-guide-team-section";

export const UsageGuideView = () => {
	return (
		<DocLayout
			title="Usage Guide"
			description="Complete guide for administrators to manage Askly. From setting up your organization to monitoring conversations and analytics."
		>
			<div className="space-y-24">
				<section>
					<InfoCard variant="heading" icon={Building2}>
						Creating Your Organization
					</InfoCard>
					<div className="mt-8">
						<StepCard variant="timeline" number="01" title="Sign Up">
							<p className="mb-4">
								Navigate to your Askly dashboard and create an account using
								email or social login providers like Google or GitHub.
							</p>
						</StepCard>

						<StepCard
							variant="timeline"
							number="02"
							title="Create Organization"
						>
							<p className="mb-4">
								You will be prompted to create or select an organization. Enter
								your organization name to complete the initial workspace setup.
							</p>
						</StepCard>

						<StepCard
							variant="timeline"
							number="03"
							title="Get Organization ID"
						>
							<p className="mb-4">
								Go to{" "}
								<span className="font-medium text-zinc-900 dark:text-white">
									Settings &rarr; Organization
								</span>
								. Copy your unique organization ID. You will need this
								identifier when configuring the widget embed code.
							</p>
						</StepCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Database}>
						Managing Knowledge Base
					</InfoCard>
					<p className="text-zinc-600 dark:text-zinc-400 mb-8 text-lg leading-relaxed">
						The knowledge base is the foundation of intelligent responses. Add
						comprehensive information to ensure accurate answers.
					</p>

					<div className="grid md:grid-cols-2 gap-6 mb-8">
						<InfoCard variant="detail" title="Uploading Files" icon={FileText}>
							<p>
								Navigate to{" "}
								<span className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
									Files
								</span>{" "}
								in the dashboard sidebar.
							</p>
							<ul className="space-y-2 ml-2">
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									<span>Select PDF files or documents</span>
								</li>
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									<span>Wait for OCR processing</span>
								</li>
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									<span>Files are indexed automatically</span>
								</li>
							</ul>
						</InfoCard>

						<InfoCard variant="detail" title="Web Crawling" icon={Globe}>
							<p>
								Navigate to{" "}
								<span className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
									Integrations &rarr; Web Crawling
								</span>
								.
							</p>
							<ul className="space-y-2 ml-2">
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									<span>Enter website URL</span>
								</li>
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									<span>Set crawl depth (1-3 recommended)</span>
								</li>
								<li className="flex items-center gap-2">
									<div className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
									<span>Review and select content</span>
								</li>
							</ul>
						</InfoCard>
					</div>

					<NoticeCard variant="alert" tone="tip">
						<strong>Pro Tip:</strong> Upload product guides, FAQs, policies,
						onboarding docs, and any other frequently referenced documents to
						improve AI accuracy.
					</NoticeCard>

					<NoticeCard
						variant="alert"
						tone="info"
						title="Embeddings & Provider Compatibility"
					>
						Askly generates 3072-dimensional vector embeddings using Google
						Gemini (<code>gemini-embedding-001</code>) or OpenAI (
						<code>text-embedding-3-large</code>). Each provider searches its own
						vector namespace. After a provider switch, existing documents are
						not searched until they are uploaded again.
					</NoticeCard>
				</section>

				<section>
					<InfoCard variant="heading" icon={Settings}>
						Widget Configuration
					</InfoCard>
					<div className="grid md:grid-cols-3 gap-6">
						<InfoCard
							variant="detail"
							title="Greeting Message"
							icon={MessageSquare}
						>
							<p className="mb-2">
								Set a welcoming first message that users see when opening the
								chat.
							</p>
							<div className="p-3 bg-white dark:bg-black/50 border border-zinc-200 dark:border-zinc-800 rounded text-sm font-mono text-zinc-500">
								"Hi! How can I help you today?"
							</div>
						</InfoCard>

						<InfoCard variant="detail" title="Quick Suggestions" icon={Layout}>
							<p>Add up to 3 quick suggestion buttons for common queries:</p>
							<div className="space-y-1">
								<span className="block text-xs bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded text-zinc-600 dark:text-zinc-400">
									Where can I find the handbook?
								</span>
								<span className="block text-xs bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded text-zinc-600 dark:text-zinc-400">
									How do I contact support?
								</span>
							</div>
						</InfoCard>

						<InfoCard variant="detail" title="Voice Settings" icon={Zap}>
							<p>
								Configure Vapi assistant ID and optional phone number for voice
								call integration.
							</p>
						</InfoCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={BarChart3}>
						Monitoring & Analytics
					</InfoCard>
					<div className="space-y-6">
						<div className="bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-1">
							<div className="grid divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 md:grid-cols-3">
								<div className="p-6">
									<h4 className="font-medium mb-2 flex items-center gap-2">
										<MessageSquare className="w-4 h-4 text-zinc-400" />
										Conversations
									</h4>
									<p className="text-sm text-zinc-500">
										View interactions in real-time. See user details, device
										metadata, and AI confidence scores. Take over chats manually
										when needed.
									</p>
								</div>
								<div className="p-6">
									<h4 className="font-medium mb-2 flex items-center gap-2">
										<Search className="w-4 h-4 text-zinc-400" />
										Knowledge Gaps
									</h4>
									<p className="text-sm text-zinc-500">
										Monitor questions where AI lacked confidence. This
										highlights missing information in your knowledge base.
									</p>
								</div>
								<div className="p-6">
									<h4 className="font-medium mb-2 flex items-center gap-2">
										<BarChart3 className="w-4 h-4 text-zinc-400" />
										Metrics
									</h4>
									<p className="text-sm text-zinc-500">
										Track total volume, average response times, and resolution
										rates to optimize your support strategy.
									</p>
								</div>
							</div>
						</div>
					</div>
				</section>

				<UsageGuideTeamSection />
			</div>
		</DocLayout>
	);
};
