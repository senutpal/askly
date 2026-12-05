export type ApiModule =
	| "challenges"
	| "contactSessions"
	| "conversations"
	| "csat"
	| "helpCenter"
	| "messages"
	| "operatorAvailability"
	| "organizations"
	| "secrets"
	| "voice"
	| "voiceTicket"
	| "widgetSettings";

export const apiModuleOrder: ApiModule[] = [
	"challenges",
	"contactSessions",
	"conversations",
	"messages",
	"csat",
	"operatorAvailability",
	"helpCenter",
	"widgetSettings",
	"organizations",
	"secrets",
	"voice",
	"voiceTicket",
];

export const apiModuleCopy: Record<
	ApiModule,
	{ title: string; description: string }
> = {
	challenges: {
		title: "Challenges",
		description:
			"Short-lived proofs that a visitor knows the organization before a contact session is created.",
	},
	contactSessions: {
		title: "Contact sessions",
		description:
			"Visitor identity, validation, export, and erasure. Sessions expire after 24 hours.",
	},
	conversations: {
		title: "Conversations",
		description:
			"Conversation creation and retrieval for the signed-in contact session.",
	},
	csat: {
		title: "Satisfaction ratings",
		description:
			"Answer and human-handoff ratings scoped to the visitor's own conversation.",
	},
	helpCenter: {
		title: "Help center",
		description:
			"Read-only public documents and organization status for the help center.",
	},
	messages: {
		title: "Messages",
		description:
			"AI prompt submission and message history for a conversation thread.",
	},
	operatorAvailability: {
		title: "Operator availability",
		description:
			"Human operator presence used by the widget before offering a handoff.",
	},
	organizations: {
		title: "Organizations",
		description:
			"Server-side organization validation through the Clerk backend API.",
	},
	secrets: {
		title: "Voice credentials",
		description:
			"Public credentials required by the widget to start a Vapi voice session.",
	},
	voice: {
		title: "Voice transcripts",
		description: "Merge and recover voice transcripts for a contact session.",
	},
	voiceTicket: {
		title: "Voice call tickets",
		description: "Create a ticket for a voice call.",
	},
	widgetSettings: {
		title: "Widget settings",
		description:
			"Greeting, suggestions, voice, theming, and proactive trigger configuration.",
	},
};

export const apiEndpointCopy: Record<string, string> = {
	"challenges.issue":
		"Issues a single-use challenge token that expires after 60 seconds. Required before creating a contact session.",
	"contactSessions.create":
		"Creates a 24-hour contact session after validating the challenge token. Returns the contact session id.",
	"contactSessions.validate":
		"Checks whether a contact session is still valid and returns its organization and expiry.",
	"contactSessions.exportData":
		"Returns a JSON export of the visitor's session, conversation summaries, and metadata.",
	"contactSessions.requestErasure":
		"Deletes the contact session and its conversations. Returns ok when the session is already gone.",
	"conversations.create":
		"Creates a conversation and greeting message for the contact session. Returns the conversation id.",
	"conversations.getMany":
		"Lists the contact session's conversations with the latest message. Requires pagination options.",
	"conversations.getOne":
		"Returns one conversation with its thread id, handoff state, and operator availability.",
	"messages.create":
		"Sends a prompt to the AI agent for a conversation thread. Accepts an optional idempotency key and pedagogy context.",
	"messages.getMany":
		"Lists messages for a thread after verifying that the contact session owns the conversation.",
	"csat.rateAnswer":
		"Records or updates an up or down rating for an assistant answer.",
	"csat.rateHandoff":
		"Records a 1 to 5 handoff rating after a human handoff has resolved the conversation.",
	"csat.getForConversation":
		"Returns the visitor's answer ratings and handoff score for one conversation.",
	"operatorAvailability.get":
		"Returns whether human operators are online within the two-minute presence window.",
	"helpCenter.organizationStatus":
		"Reports whether the organization has a public help center or organization record.",
	"helpCenter.listDocuments":
		"Lists ready public documents for an organization. The limit defaults to 25 and caps at 50.",
	"helpCenter.getDocument":
		"Returns one public document up to the content limit, or null when it is not public.",
	"widgetSettings.getByOrganizationId":
		"Returns the widget configuration for an organization, or null when it has not been created.",
	"organizations.validate":
		"Validates an organization through the Clerk backend API. Returns a valid flag without exposing secrets.",
	"secrets.getVapiSecrets":
		"Returns the organization's public Vapi API key for an active contact session.",
	"voice.getVoiceMergeRecovery":
		"Returns the status of a voice transcript merge.",
	"voice.mergeTranscript": "Starts or resumes a voice transcript merge.",
	"voice.retryVoiceMergeFinish": "Retries a voice transcript merge.",
	"voiceTicket.create": "Creates a ticket bound to a voice call session.",
};
