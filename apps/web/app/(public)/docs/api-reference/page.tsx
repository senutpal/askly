import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { ApiReferenceView } from "@/features/docs/components/views/api-reference-view";

export const metadata: Metadata = {
	title: "API Reference | Askly",
	description: "API documentation and endpoints",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/api-reference` },
};

export default function ApiReferencePage() {
	return <ApiReferenceView />;
}
