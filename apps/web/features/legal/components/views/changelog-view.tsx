import type { ReactNode } from "react";
import {
	type ChangelogBlock,
	parseChangelog,
	readChangelog,
} from "../../lib/changelog";
import { ChangelogInline } from "../changelog-inline";
import { LegalShell } from "../legal-shell";

type ChangelogEntry = {
	id: string;
	title: string;
	blocks: ChangelogBlock[];
};

type ChangelogRelease = {
	id: string;
	title: string;
	date: string | null;
	intro: ChangelogBlock[];
	entries: ChangelogEntry[];
};

const DATE = /(\d{4}-\d{2}-\d{2})/;

const releaseHeading = (
	text: string,
): { title: string; date: string | null } => {
	const cleaned = text.replace(/\[([^\]]+)\]/g, "$1").trim();
	const match = DATE.exec(cleaned);

	if (!match) {
		return { title: cleaned, date: null };
	}

	const title = cleaned
		.replace(DATE, "")
		.replace(/\s*[-–—]\s*$/, "")
		.replace(/\s{2,}/g, " ")
		.trim();

	return { title: title || "Release", date: match[1] ?? null };
};

const blockKey = (block: ChangelogBlock) => {
	if (block.kind === "heading") {
		return `heading-${block.level}-${block.text}`;
	}
	if (block.kind === "list") {
		return `list-${block.items.join("|")}`;
	}
	return `paragraph-${block.text}`;
};

const groupReleases = (blocks: ChangelogBlock[]) => {
	const intro: ChangelogBlock[] = [];
	const releases: ChangelogRelease[] = [];
	let releaseCount = 0;
	let entryCount = 0;
	let current: ChangelogRelease | null = null;
	let entry: ChangelogEntry | null = null;

	for (const block of blocks) {
		if (block.kind === "heading" && block.level === 1) {
			continue;
		}
		if (block.kind === "heading" && block.level === 2) {
			const heading = releaseHeading(block.text);
			releaseCount += 1;
			current = {
				...heading,
				id: `release-${releaseCount}`,
				intro: [],
				entries: [],
			};
			releases.push(current);
			entry = null;
			continue;
		}
		if (block.kind === "heading") {
			if (!current) {
				releaseCount += 1;
				current = {
					id: `release-${releaseCount}`,
					title: "Updates",
					date: null,
					intro: [],
					entries: [],
				};
				releases.push(current);
			}
			entryCount += 1;
			entry = {
				id: `entry-${entryCount}`,
				title: block.text,
				blocks: [],
			};
			current.entries.push(entry);
			continue;
		}
		if (entry) {
			entry.blocks.push(block);
		} else if (current) {
			current.intro.push(block);
		} else {
			intro.push(block);
		}
	}

	return { intro, releases };
};

const renderBlock = (block: ChangelogBlock): ReactNode => {
	if (block.kind === "heading") {
		return (
			<h3
				className="text-base font-semibold tracking-tight text-foreground"
				key={blockKey(block)}
			>
				{block.text}
			</h3>
		);
	}

	if (block.kind === "list") {
		const Tag = block.ordered ? "ol" : "ul";

		return (
			<Tag
				className={`space-y-2 pl-5 text-sm leading-7 text-ink-muted [&_li]:pl-1 [&_li]:marker:text-ink-subtle ${
					block.ordered ? "list-decimal" : "list-disc"
				}`}
				key={blockKey(block)}
			>
				{block.items.map((item) => (
					<li key={item}>
						<ChangelogInline text={item} />
					</li>
				))}
			</Tag>
		);
	}

	return (
		<p className="text-sm leading-7 text-ink-muted" key={blockKey(block)}>
			<ChangelogInline text={block.text} />
		</p>
	);
};

const renderEntry = (entry: ChangelogEntry) => (
	<div
		className="grid gap-3 border-t border-hairline py-6 first:border-t-0 first:pt-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6"
		key={entry.id}
	>
		<h3>
			<span className="inline-flex rounded-full border border-hairline bg-surface-2 px-2.5 py-1 text-xs font-medium tracking-wide text-ink-muted">
				{entry.title}
			</span>
		</h3>
		<div className="space-y-3">{entry.blocks.map(renderBlock)}</div>
	</div>
);

const renderRelease = (release: ChangelogRelease) => (
	<section
		className="border-b border-hairline py-6 first:pt-0 last:border-b-0 last:pb-0"
		key={release.id}
	>
		<div className="flex flex-wrap items-baseline justify-between gap-3">
			<h2 className="text-xl font-semibold tracking-tight text-foreground">
				{release.title}
			</h2>
			{release.date ? (
				<time
					className="font-mono text-xs tabular-nums text-ink-subtle"
					dateTime={release.date}
				>
					{release.date}
				</time>
			) : null}
			{!release.date && release.title.toLowerCase() !== "unreleased" ? (
				<span className="inline-flex rounded-full border border-hairline bg-surface-2 px-2.5 py-1 text-xs font-medium text-ink-subtle">
					Unreleased
				</span>
			) : null}
		</div>
		{release.intro.length > 0 ? (
			<div className="mt-4 space-y-3">{release.intro.map(renderBlock)}</div>
		) : null}
		{release.entries.length > 0 ? (
			<div className="mt-4">{release.entries.map(renderEntry)}</div>
		) : null}
	</section>
);

export const ChangelogView = () => {
	const markdown = readChangelog();
	const blocks = markdown ? parseChangelog(markdown) : [];
	const { intro, releases } = groupReleases(blocks);

	return (
		<LegalShell
			description="Notable changes to Askly, grouped by release and rendered from the repository changelog."
			title="Changelog"
		>
			{blocks.length > 0 ? (
				<>
					{intro.length > 0 ? (
						<div className="mb-8 space-y-3">{intro.map(renderBlock)}</div>
					) : null}
					<div>{releases.map(renderRelease)}</div>
				</>
			) : (
				<section className="border-b border-hairline pb-8">
					<p className="text-sm leading-7 text-ink-muted">
						This build does not include the repository changelog. Read it at{" "}
						<a
							className="font-medium text-link-accent underline decoration-link-accent/40 underline-offset-4 transition-colors duration-150 hover:decoration-link-accent"
							href="https://github.com/senutpal/askly/blob/main/CHANGELOG.md"
							rel="noreferrer"
							target="_blank"
						>
							github.com/senutpal/askly
						</a>
						.
					</p>
				</section>
			)}
		</LegalShell>
	);
};
