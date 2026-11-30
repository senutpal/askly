import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { DeploymentView } from "@/features/docs/components/views/deployment-view";

export const metadata: Metadata = {
	title: "Deployment | Askly",
	description: "Deploy Askly to production",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/deployment` },
};

export default function ArchitecturePage() {
	return <DeploymentView />;
}
