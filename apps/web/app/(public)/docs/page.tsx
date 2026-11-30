import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { DocsLandingView } from "@/features/docs/components/views/docs-landing-view";

export const metadata: Metadata = {
	title: "Documentation | Askly",
	description:
		"Everything you need to integrate Askly’s multilingual support agent. Deliver grounded, instant answers with our API.",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs` },
};

export default function DocsPage() {
	return <DocsLandingView />;
}
