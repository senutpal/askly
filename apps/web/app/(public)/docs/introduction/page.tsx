import type { Metadata } from "next";
import { DocPage } from "@/features/docs/components/doc-page";
import { docsMetadata, docsPages } from "@/features/docs/config/pages";

const page = docsPages.introduction;

export const metadata: Metadata = docsMetadata(
	page.title,
	page.description,
	"/docs/introduction",
);

export default function IntroductionPage() {
	return <DocPage {...page} />;
}
