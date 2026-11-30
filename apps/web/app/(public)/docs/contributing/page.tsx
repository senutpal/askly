import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { ContributingView } from "@/features/docs/components/views/contributing-view";

export const metadata: Metadata = {
	title: "Contributing | Askly",
	description: "Contribute to the Askly open source project",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/contributing` },
};

export default function ContributingPage() {
	return <ContributingView />;
}
