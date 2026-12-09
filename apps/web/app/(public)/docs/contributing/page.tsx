import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.contributing;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/contributing",
);

export default function ContributingPage() {
	return <DocPage {...page} />;
}
