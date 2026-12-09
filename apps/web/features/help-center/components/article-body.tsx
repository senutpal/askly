import { toArticleParagraphs } from "../lib/format";

export const ArticleBody = ({
	content,
	emptyLabel,
}: {
	content: string;
	emptyLabel: string;
}) => {
	const paragraphs = toArticleParagraphs(content);

	if (paragraphs.length === 0) {
		return <p className="text-sm text-ink-subtle">{emptyLabel}</p>;
	}

	return (
		<div className="space-y-5 text-[15px] leading-7 text-ink-muted" lang="">
			{paragraphs.map((paragraph) => (
				<p className="whitespace-pre-wrap text-pretty" key={paragraph.id}>
					{paragraph.text}
				</p>
			))}
		</div>
	);
};
