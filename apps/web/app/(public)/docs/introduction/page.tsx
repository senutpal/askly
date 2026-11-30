import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { IntroductionView } from "@/features/docs/components/views/introduction-view";

export const metadata: Metadata = {
	title: "Introduction | Askly",
	description: "Learn what Askly is and how it can help your organization",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/introduction` },
};

export default function ArchitecturePage() {
	return <IntroductionView />;
}
