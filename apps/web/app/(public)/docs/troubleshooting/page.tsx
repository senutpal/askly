import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.troubleshooting;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/troubleshooting",
);

export default function TroubleshootingPage() {
	return <DocPage {...page} />;
}
