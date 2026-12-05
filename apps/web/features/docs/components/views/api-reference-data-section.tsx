import { Code2, Database } from "lucide-react";
import { InfoCard } from "../cards";

export const ApiReferenceDataSection = () => (
	<section>
		<InfoCard variant="heading" icon={Database}>
			Data Models
		</InfoCard>

		<div className="space-y-8">
			<div className="space-y-3">
				<h3 className="text-lg font-medium text-zinc-900 dark:text-white flex items-center gap-2">
					<Code2 className="w-4 h-4 text-zinc-400" /> Public Conversation
				</h3>
				<InfoCard
					variant="code"
					filename="types/conversation.ts"
					code={`interface PublicConversation {
  _id: Id<"conversations">;
  status: "unresolved" | "escalated" | "resolved";
  threadId: string;
  handoffAt?: number;
  humanControlled?: boolean;
  operatorAvailability?: {
    status: "online" | "away";
    onlineOperators: number;
    lastSeenAt: number | null;
    availableLastSeenAt: number | null;
    windowMs: number;
  };
}

interface PublicConversationListItem {
  _id: Id<"conversations">;
  _creationTime: number;
  status: "unresolved" | "escalated" | "resolved";
  organizationId: string;
  threadId: string;
  lastMessage: {
    text: string;
    role: "user" | "assistant" | "system" | "tool";
    at: number;
    agentName?: string;
  } | null;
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
  _creationTime: number;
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
  proactiveTriggers?: Array<{
    id?: string;
    type: "page" | "dwell" | "intent";
    match?: { url?: string; afterMs?: number; keywords?: string[] };
    message: string;
    action?: "prompt" | "open-chat";
    limits?: { maxPerSession?: number; cooldownMs?: number };
  }>;
  updatedAt?: number;
}`}
				/>
			</div>
		</div>
	</section>
);
