import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { TroubleshootingView } from "@/features/docs/components/views/troubleshooting-view";

export const metadata: Metadata = {
	title: "Troubleshooting | Askly",
	description: "Common issues and solutions",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/troubleshooting` },
};

export default function TroubleshootingPage() {
	return <TroubleshootingView />;
}
