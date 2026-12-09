import type React from "react";
import { DocLayout } from "../components/doc-layout";
import { type DocSource, readDocument } from "../lib/markdown/load";
import { Markdown } from "../lib/markdown/render";

interface DocPageProps {
	source: DocSource | DocSource[];
	title: string;
	description?: string;
	slots?: Record<string, React.ReactNode>;
}

export const DocPage = ({
	source,
	title,
	description,
	slots,
}: DocPageProps) => {
	const document = readDocument(source);
	return (
		<DocLayout title={title} description={description} toc={document.headings}>
			<Markdown blocks={document.blocks} slots={slots} />
		</DocLayout>
	);
};
