import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import { LANDING_DESCRIPTION, LANDING_TITLE } from "@/features/landing/config";

const ORGANIZATION = {
	"@context": "https://schema.org",
	"@type": "Organization",
	"@id": `${PUBLIC_APP_ORIGIN}/#organization`,
	name: LANDING_TITLE,
	url: PUBLIC_APP_ORIGIN,
	description: LANDING_DESCRIPTION,
	logo: `${PUBLIC_APP_ORIGIN}/logo.svg`,
	sameAs: ["https://github.com/senutpal/askly"],
} as const;

const FAQ = {
	"@context": "https://schema.org",
	"@type": "FAQPage",
	"@id": `${PUBLIC_APP_ORIGIN}/#faq`,
	mainEntity: [
		{
			"@type": "Question",
			name: "What is Askly?",
			acceptedAnswer: {
				"@type": "Answer",
				text: `${LANDING_TITLE} is an AI support agent for organizations, grounded in their own documents.`,
			},
		},
		{
			"@type": "Question",
			name: "How does Askly answer customer questions?",
			acceptedAnswer: {
				"@type": "Answer",
				text: "Askly answers from your docs in your customer’s language and sends the full conversation to your team when needed.",
			},
		},
		{
			"@type": "Question",
			name: "How do I get started with Askly?",
			acceptedAnswer: {
				"@type": "Answer",
				text: "Add your help content, embed the chat widget on your site, and take over conversations from your inbox when a customer asks for a person.",
			},
		},
	],
} as const;

export const OrganizationJsonLd = () => (
	// biome-ignore lint/suspicious/noDangerouslySetInnerHtml: static structured data
	<script
		type="application/ld+json"
		dangerouslySetInnerHTML={{
			__html: JSON.stringify(ORGANIZATION).replace(/</g, "\\u003c"),
		}}
	/>
);

export const FaqJsonLd = () => (
	// biome-ignore lint/suspicious/noDangerouslySetInnerHtml: static structured data
	<script
		type="application/ld+json"
		dangerouslySetInnerHTML={{
			__html: JSON.stringify(FAQ).replace(/</g, "\\u003c"),
		}}
	/>
);
