import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { FeaturesView } from "@/features/docs/components/views/features-view";

export const metadata: Metadata = {
	title: "Features | Askly",
	description: "Explore all the features Askly has to offer",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/features` },
};

export default function ArchitecturePage() {
	return <FeaturesView />;
}
