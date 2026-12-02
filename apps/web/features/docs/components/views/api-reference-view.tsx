import {
	Code2,
	Database,
	Globe,
	Server,
	Settings,
	Shield,
	Terminal,
	Zap,
} from "lucide-react";
import { InfoCard, NoticeCard } from "../cards";
import { DocLayout } from "../doc-layout";
import { ApiReferenceErrorSection } from "./api-reference-error-section";

export const ApiReferenceView = () => {
	return (
		<DocLayout
			title="API Reference"
			description="Comprehensive documentation for the Askly Widget JavaScript API and Convex Backend endpoints."
		>
			<div className="space-y-24">
				<section>
					<InfoCard variant="heading" icon={Terminal}>
						Widget JavaScript API
					</InfoCard>
					<p className="mb-8 text-zinc-600 dark:text-zinc-400 leading-relaxed">
						The Askly widget exposes a global{" "}
						<code className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-sm font-mono text-zinc-900 dark:text-zinc-200">
							window.AsklyWidget
						</code>{" "}
						object allows for programmatic control over the chat interface.
					</p>

					<InfoCard
						variant="api"
						title="init(config)"
						label="Method"
						description="Initialize or reinitialize the widget with specific configuration options. This must be called before other methods."
					>
						<InfoCard
							variant="code"
							code={`window.AsklyWidget.init({
  organizationId: 'org_xxxxxxxx',
  position: 'bottom-right',
  theme: 'dark'
});`}
						/>
						<InfoCard
							variant="table"
							params={[
								{
									name: "organizationId",
									type: "string",
									desc: "Your unique Clerk organization identifier.",
									required: true,
								},
								{
									name: "position",
									type: "string",
									desc: "'bottom-right' or 'bottom-left'. Defaults to right.",
								},
								{
									name: "theme",
									type: "string",
									desc: "Force 'light' or 'dark' mode. Defaults to system.",
								},
							]}
						/>
					</InfoCard>

					<div className="grid md:grid-cols-2 gap-6">
						<InfoCard variant="api" title="show()" label="Void">
							<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
								Programmatically opens the widget interface.
							</p>
							<InfoCard variant="code" code="window.AsklyWidget.show();" />
						</InfoCard>

						<InfoCard variant="api" title="hide()" label="Void">
							<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
								Minimizes the widget interface.
							</p>
							<InfoCard variant="code" code="window.AsklyWidget.hide();" />
						</InfoCard>
					</div>

					<InfoCard variant="api" title="destroy()" label="Void">
						<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
							Removes the widget from the DOM and cleans up event listeners.
							Requires script reload to re-initialize.
						</p>
						<InfoCard variant="code" code="window.AsklyWidget.destroy();" />
					</InfoCard>
				</section>

				<section>
					<InfoCard variant="heading" icon={Server}>
						Convex Backend API
					</InfoCard>
					<p className="mb-8 text-zinc-600 dark:text-zinc-400 leading-relaxed">
						Server-side queries and mutations exposed via the Convex client.
						These are utilized internally by the widget but can be accessed
						directly for custom implementations.
					</p>

					<NoticeCard
						variant="box"
						icon={Shield}
						title="Authentication Required"
					>
						Direct backend API access is secured via Clerk. The widget handles
						token management automatically. Custom implementations must ensure a
						valid session.
					</NoticeCard>

					<div className="mt-8 space-y-8">
						<InfoCard
							variant="api"
							title="api.public.widgetSettings.get"
							label="Query"
						>
							<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
								Retrieves configuration for the chat interface.
							</p>
							<InfoCard
								variant="code"
								code={`const settings = await convex.query(
  api.public.widgetSettings.get,
  { organizationId: "org_xxxxxxxx" }
);`}
							/>
						</InfoCard>

						<InfoCard
							variant="api"
							title="api.public.messages.send"
							label="Mutation"
						>
							<p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
								Sends a new message to the AI agent or support thread.
							</p>
							<InfoCard
								variant="code"
								code={`await convex.mutation(api.public.messages.send, {
  organizationId: "org_xxxxxxxx",
  threadId: "thread_abc123",
  content: "Where can I find the policy?",
  contactSessionId: "session_xyz"
});`}
							/>
						</InfoCard>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Database}>
						Data Models
					</InfoCard>

					<div className="space-y-8">
						<div className="space-y-3">
							<h3 className="text-lg font-medium text-zinc-900 dark:text-white flex items-center gap-2">
								<Code2 className="w-4 h-4 text-zinc-400" /> Conversation
							</h3>
							<InfoCard
								variant="code"
								filename="types/conversation.ts"
								code={`interface Conversation {
  _id: Id<"conversations">;
  threadId: string;
  organizationId: string;
  contactSessionId: Id<"contactSessions">;
  status: "unresolved" | "escalated" | "resolved";
  _creationTime: number;
}`}
							/>
						</div>

						<div className="space-y-3">
							<h3 className="text-lg font-medium text-zinc-900 dark:text-white flex items-center gap-2">
								<Code2 className="w-4 h-4 text-zinc-400" /> Widget Settings
							</h3>
							<InfoCard
								variant="code"
								filename="types/settings.ts"
								code={`interface WidgetSettings {
  _id: Id<"widgetSettings">;
  organizationId: string;
  greetMessage: string;
  defaultSuggestions: {
    suggestion1?: string;
    suggestion2?: string;
    suggestion3?: string;
  };
  vapiSettings: {
    assistantId?: string;
    phoneNumber?: string;
  };
  theming?: {
    colors?: { primary?: string; background?: string; text?: string; surface?: string };
    logo?: string;
    font?: string;
    position?: "bottom-right" | "bottom-left";
    branding?: { name?: string; url?: string; showPoweredBy?: boolean };
  };
}`}
							/>
						</div>
					</div>
				</section>

				<section>
					<InfoCard variant="heading" icon={Globe}>
						Webhooks (Beta)
					</InfoCard>
					<div className="bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-1">
						<div className="grid divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 md:grid-cols-3">
							<div className="p-6">
								<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center mb-4">
									<Settings className="w-4 h-4" />
								</div>
								<h4 className="font-medium mb-2">Configuration</h4>
								<p className="text-sm text-zinc-500">
									Configure endpoints in the Dashboard at Admin → Webhooks
									(admin only).
								</p>
							</div>
							<div className="p-6">
								<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center mb-4">
									<Zap className="w-4 h-4" />
								</div>
								<h4 className="font-medium mb-2">Events</h4>
								<p className="text-sm text-zinc-500">
									Signed `conversation.created`, `conversation.escalated`,
									`conversation.resolved`, `message.created`, `rating.created`,
									and `handoff.created`, filtered per endpoint. Recipes for
									Slack and Zapier are in the webhooks guide.
								</p>
							</div>
							<div className="p-6">
								<div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center mb-4">
									<Shield className="w-4 h-4" />
								</div>
								<h4 className="font-medium mb-2">Security</h4>
								<p className="text-sm text-zinc-500">
									All payloads are signed with `X-Askly-Signature` (HMAC-SHA256)
									using your per-endpoint secret.
								</p>
							</div>
						</div>
					</div>
				</section>

				<ApiReferenceErrorSection />
			</div>
		</DocLayout>
	);
};
