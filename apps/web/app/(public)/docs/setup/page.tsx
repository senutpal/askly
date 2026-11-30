import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { SetupView } from "@/features/docs/components/views/setup-view";

export const metadata: Metadata = {
	title: "Setup & Installation | Askly",
	description: "Detailed configuration and environment setup",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/setup` },
};

export default function ArchitecturePage() {
	return <SetupView />;
}
