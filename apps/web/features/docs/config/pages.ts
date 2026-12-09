import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import type { DocSource } from "../lib/markdown/load";

export interface DocsPageConfig {
	title: string;
	description: string;
	source: DocSource | DocSource[];
}

export const docsPages = {
	index: {
		title: "Documentation",
		description:
			"Everything you need to integrate Askly’s multilingual support agent. Deliver grounded, instant answers with our API.",
		source: { path: "docs/index.md" },
	},
	introduction: {
		title: "Introduction to Askly",
		description:
			"Learn what Askly is and how it transforms support through AI.",
		source: { path: "docs/introduction.md" },
	},
	features: {
		title: "Platform Features",
		description:
			"Explore the intelligent capabilities that power the Askly support experience.",
		source: { path: "docs/features.md" },
	},
	quickStart: {
		title: "Quick Start",
		description:
			"Get your AI support agent running locally in under five minutes.",
		source: { path: "docs/quick-start.md" },
	},
	setup: {
		title: "Setup & Configuration",
		description:
			"Detailed configuration and environment setup for every Askly application service.",
		source: [
			{ path: "docs/setup.md" },
			{ path: "docs/environment.md", demote: 1 },
		],
	},
	deployment: {
		title: "Deployment",
		description:
			"Deploy Askly to production with Convex and Vercel. A step-by-step guide to going live.",
		source: { path: "docs/deployment.md" },
	},
	integration: {
		title: "Widget Integration",
		description:
			"Embed the Askly chat widget on any website with a script tag or the programmatic API.",
		source: { path: "docs/integration.md" },
	},
	customization: {
		title: "Customization",
		description:
			"Configure appearance, behavior, and intelligence settings to match your brand.",
		source: { path: "docs/customization.md" },
	},
	architecture: {
		title: "Architecture",
		description:
			"Understand the technical design, data flow, and component structure of Askly.",
		source: { path: "docs/architecture.md" },
	},
	usageGuide: {
		title: "Usage Guide",
		description:
			"Complete guide for administrators, from organization setup to analytics.",
		source: { path: "docs/usage-guide.md" },
	},
	apiReference: {
		title: "API Reference",
		description:
			"Reference for the Askly Widget JavaScript API and the public Convex backend functions used by the widget.",
		source: { path: "docs/api-reference.md" },
	},
	troubleshooting: {
		title: "Troubleshooting",
		description:
			"Diagnose and resolve common issues during installation, configuration, and deployment.",
		source: { path: "docs/troubleshooting.md" },
	},
	contributing: {
		title: "Contributing",
		description:
			"Help make Askly better. Fix bugs, improve docs, or add features.",
		source: { path: "CONTRIBUTING.md" },
	},
} satisfies Record<string, DocsPageConfig>;

export const docsMetadata = (
	title: string,
	description: string,
	path: string,
): Metadata => ({
	title: `${title} | Askly`,
	description,
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}${path}` },
});
