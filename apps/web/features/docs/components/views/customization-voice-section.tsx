import { Mic } from "lucide-react";
import { InfoCard, NoticeCard } from "../cards";

export const CustomizationVoiceSection = () => (
	<section>
		<InfoCard variant="heading" icon={Mic}>
			Voice Assistant
		</InfoCard>
		<InfoCard variant="detail" title="Vapi Integration" icon={Mic}>
			<p className="mb-4">
				Enable real-time voice conversations by connecting a Vapi assistant.
				This adds a call button to the widget header.
			</p>
			<div className="space-y-4">
				<div className="grid gap-4 sm:grid-cols-2">
					<div className="p-3 bg-white dark:bg-black/20 border border-zinc-200 dark:border-zinc-800 rounded-lg">
						<h5 className="text-sm font-medium mb-1">Assistant ID</h5>
						<p className="text-xs text-zinc-500">
							Required. Copy this from your Vapi dashboard after creating an
							assistant.
						</p>
					</div>
					<div className="p-3 bg-white dark:bg-black/20 border border-zinc-200 dark:border-zinc-800 rounded-lg">
						<h5 className="text-sm font-medium mb-1">Phone Number</h5>
						<p className="text-xs text-zinc-500">
							Optional. Allows users to dial a traditional phone number.
						</p>
					</div>
				</div>
			</div>
			<NoticeCard variant="alert" tone="warning">
				Voice calls require an active Vapi subscription. The call button will
				auto-hide if no ID is provided.
			</NoticeCard>
		</InfoCard>
	</section>
);
