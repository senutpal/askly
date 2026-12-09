import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.setup;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/setup",
);

export default function SetupPage() {
	return <DocPage {...page} />;
}
