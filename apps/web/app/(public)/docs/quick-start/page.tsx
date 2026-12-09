import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.quickStart;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/quick-start",
);

export default function QuickStartPage() {
	return <DocPage {...page} />;
}
