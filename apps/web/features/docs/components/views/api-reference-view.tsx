import { Globe, Settings, Shield, Zap } from "lucide-react";
import { InfoCard } from "../cards";
import { DocLayout } from "../doc-layout";
import { ApiReferenceDataSection } from "./api-reference-data-section";
import { ApiReferenceErrorSection } from "./api-reference-error-section";
import { ApiReferencePublicSection } from "./api-reference-public-section";
import { ApiReferenceWidgetSection } from "./api-reference-widget-section";

export const ApiReferenceView = () => {
	return (
		<DocLayout
			title="API Reference"
			description="Reference for the Askly Widget JavaScript API and the public Convex backend functions used by the widget."
		>
			<div className="space-y-24">
				<ApiReferenceWidgetSection />
				<ApiReferencePublicSection />
				<ApiReferenceDataSection />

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
