import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.customization;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/customization",
);

export default function CustomizationPage() {
	return <DocPage {...page} />;
}
