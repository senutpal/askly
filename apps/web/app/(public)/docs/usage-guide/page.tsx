import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { UsageGuideView } from "@/features/docs/components/views/usage-guide-view";

export const metadata: Metadata = {
	title: "Usage Guide | Askly",
	description: "Complete guide for Askly administrators",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/usage-guide` },
};

export default function UsageGuidePage() {
	return <UsageGuideView />;
}
