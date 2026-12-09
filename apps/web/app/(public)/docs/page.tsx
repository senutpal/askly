import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.index;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs",
);

export default function DocsPage() {
	return <DocPage {...page} />;
}
