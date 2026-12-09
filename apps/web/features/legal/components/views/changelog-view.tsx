import type { ReactNode } from "react";
import {
	type ChangelogBlock,
	parseChangelog,
	readChangelog,
} from "../../lib/changelog";
import { ChangelogInline } from "../changelog-inline";
import { LegalShell } from "../legal-shell";

const renderBlock = (block: ChangelogBlock, index: number): ReactNode => {
	switch (block.kind) {
		case "heading": {
			if (block.level === 1) {
				return null;
			}
			if (block.level === 2) {
				return (
					<h2
						className="border-b border-border/60 pb-2 text-2xl font-semibold tracking-tight text-foreground"
						key={index}
					>
						{block.text}
					</h2>
				);
			}
			return (
				<h3
					className="pt-2 text-base font-semibold text-foreground"
					key={index}
				>
					{block.text}
				</h3>
			);
		}
		case "list": {
			const Tag = block.ordered ? "ol" : "ul";
			return (
				<Tag
					className={`space-y-2 pl-5 text-sm leading-7 text-muted-foreground ${
						block.ordered ? "list-decimal" : "list-disc"
					}`}
					key={index}
				>
					{block.items.map((item) => (
						<li key={item}>
							<ChangelogInline text={item} />
						</li>
					))}
				</Tag>
			);
		}
		case "paragraph":
			return (
				<p className="text-sm leading-7 text-muted-foreground" key={index}>
					<ChangelogInline text={block.text} />
				</p>
			);
	}
};

export const ChangelogView = () => {
	const markdown = readChangelog();
	const blocks = markdown ? parseChangelog(markdown) : [];

	return (
		<LegalShell
			description="Notable changes to Askly, rendered from the repository's CHANGELOG.md."
			title="Changelog"
		>
			{markdown ? (
				<div className="space-y-6 [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4">
					{blocks.map(renderBlock)}
				</div>
			) : (
				<p className="text-sm leading-7 text-muted-foreground">
					This build does not include the repository changelog. Read it at{" "}
					<a
						className="font-medium text-foreground underline underline-offset-4"
						href="https://github.com/senutpal/askly/blob/main/CHANGELOG.md"
						rel="noreferrer"
						target="_blank"
					>
						github.com/senutpal/askly
					</a>
					.
				</p>
			)}
		</LegalShell>
	);
};
