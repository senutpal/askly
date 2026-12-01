import type { SupportedLanguage } from "@workspace/shared/types";

export type ArticleParagraph = {
	id: string;
	text: string;
};

export const formatHelpCenterDate = (
	timestamp: number,
	locale: SupportedLanguage,
): string => {
	try {
		return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
			timestamp,
		);
	} catch {
		return new Date(timestamp).toISOString().slice(0, 10);
	}
};

export const toArticleParagraphs = (content: string): ArticleParagraph[] => {
	const occurrences = new Map<string, number>();

	return content
		.split(/\n{2,}/)
		.map((text) => text.trim())
		.filter((text) => text.length > 0)
		.map((text) => {
			const occurrence = occurrences.get(text) ?? 0;
			occurrences.set(text, occurrence + 1);

			return {
				id: `${text.slice(0, 48)}-${occurrence}`,
				text,
			};
		});
};
