import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { IntegrationView } from "@/features/docs/components/views/integration-view";

export const metadata: Metadata = {
	title: "Widget Integration | Askly",
	description: "Embed Askly on your website",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/integration` },
};

export default function IntegrationPage() {
	return <IntegrationView />;
}
