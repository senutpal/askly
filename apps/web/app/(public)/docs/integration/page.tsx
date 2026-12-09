import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.integration;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/integration",
);

export default function IntegrationPage() {
	return <DocPage {...page} />;
}
