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
		return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
	}

	return (
		<div className="space-y-5 text-base leading-8 text-foreground/90" lang="">
			{paragraphs.map((paragraph) => (
				<p key={paragraph.id} className="whitespace-pre-wrap">
					{paragraph.text}
				</p>
			))}
		</div>
	);
};
