import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { ArchitectureView } from "@/features/docs/components/views/architecture-view";

export const metadata: Metadata = {
	title: "Architecture | Askly",
	description: "Understand how Askly works under the hood",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/architecture` },
};

export default function ArchitecturePage() {
	return <ArchitectureView />;
}
