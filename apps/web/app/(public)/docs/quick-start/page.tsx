import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { QuickStartView } from "@/features/docs/components/views/quick-start-view";

export const metadata: Metadata = {
	title: "Quick Start | Askly",
	description: "Quick start guide to get Askly running",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/quick-start` },
};

export default function ArchitecturePage() {
	return <QuickStartView />;
}
