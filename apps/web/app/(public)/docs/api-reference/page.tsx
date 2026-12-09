import type { Metadata } from "next";
import { ApiReferencePublicSection } from "@/features/docs/components/api-reference-public-section";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.apiReference;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/api-reference",
);

export default function ApiReferencePage() {
	return (
		<DocPage
			{...page}
			slots={{ "api-endpoints": <ApiReferencePublicSection /> }}
		/>
	);
}
