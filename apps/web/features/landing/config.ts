import {
	PUBLIC_APP_ORIGIN,
	PUBLIC_WIDGET_ORIGIN,
	widgetScriptSrc,
} from "@workspace/shared/config/urls";

export const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || PUBLIC_APP_ORIGIN;

export const LANDING_TITLE = "Askly";

export const LANDING_DESCRIPTION =
	"Askly answers customer questions strictly from your docs with inline citations, refuses when evidence is missing, replies in your customer’s language, and hands off the full thread.";

export const LANDING_OG_IMAGE = `${SITE_URL}/og/og-hero.jpg`;

export const LANDING_OG_IMAGE_ALT =
	"Askly product page: support answers grounded in documentation, with inline citations and team handoff.";

export const LANDING_LINKS = {
	docs: "/docs",
	features: "/docs/features",
	setup: "/docs/integration",
	top: "#top",
	github: "https://github.com/senutpal/askly",
} as const;

const widgetOrigin = process.env.NEXT_PUBLIC_WIDGET_URL || PUBLIC_WIDGET_ORIGIN;

export const EMBED_SCRIPT = `<script
  src="${widgetScriptSrc(widgetOrigin)}"
  data-organization-id="org_xxxxxxxx"
  data-position="bottom-right"
></script>`;

export const SETUP_STEPS = [
	{
		title: "Add your docs",
		detail:
			"Upload PDFs and images, or crawl the pages you already publish. Askly indexes each source before it answers.",
	},
	{
		title: "Embed the widget",
		detail:
			"Add one script tag to your site. Set the greeting and suggested questions in the dashboard.",
	},
	{
		title: "Take over the thread",
		detail:
			"When a customer asks for a person, the full conversation and its citations land in your inbox.",
	},
];

export type DemoStatusTone = "success" | "warning" | "neutral";

export type DemoExample = {
	name: string;
	question: string;
	reply: string;
	lang: string;
	source?: string;
	snippet?: string;
	status?: string;
	statusTone?: DemoStatusTone;
};

export const DEMO_EXAMPLES: DemoExample[] = [
	{
		name: "Grounded citation",
		question: "Does the Team plan include SSO?",
		reply:
			"Yes. SSO is included on the Team plan, and admins can require it for every member. [1]",
		lang: "en",
		source: "Security and access · p. 4",
		snippet:
			"SSO is available on the Team plan. Admins can require SSO for every member under Settings → Security.",
		status: "Grounded · 1 source · Link OK",
		statusTone: "success",
	},
	{
		name: "Strict refusal",
		question: "Can you refund a charge after 30 days?",
		reply:
			"The docs do not cover refunds after 30 days, so I won’t guess. I can pass this thread to the team.",
		lang: "en",
		status: "Grounded refusal · No source found",
		statusTone: "warning",
	},
	{
		name: "Multilingual routing",
		question: "मैं अपना प्लान महीने के बीच में बदल सकता हूँ?",
		reply:
			"हाँ। आप Settings → Billing में अपना प्लान बदल सकते हैं। बदलाव अगले बिलिंग चक्र से लागू होगा।",
		lang: "hi",
		source: "Plan changes · Billing",
		snippet:
			"You can change your plan from Settings → Billing. The change applies on your next billing cycle.",
		status: "Language detected · Hindi",
		statusTone: "success",
	},
	{
		name: "Team handoff",
		question: "Can I speak to a person about this charge?",
		reply:
			"I’ll send this thread to support with the full history and citations attached, so you don’t have to repeat yourself.",
		lang: "en",
		status: "Handoff ready · Full thread attached",
		statusTone: "success",
	},
];
