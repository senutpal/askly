import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.deployment;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/deployment",
);

export default function DeploymentPage() {
	return <DocPage {...page} />;
}
