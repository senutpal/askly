import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.architecture;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/architecture",
);

export default function ArchitecturePage() {
	return <DocPage {...page} />;
}
