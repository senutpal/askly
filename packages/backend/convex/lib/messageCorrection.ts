import type { MessageDoc } from "@convex-dev/agent";

type ContentPart = Record<string, unknown> & { type: string };

export const messagePlainText = (message: MessageDoc): string => {
	const content = message.message?.content;
	if (typeof content === "string") return content;
	if (!Array.isArray(content)) return message.text ?? "";
	return content
		.filter(
			(part): part is { type: "text"; text: string } =>
				!!part &&
				typeof part === "object" &&
				(part as ContentPart).type === "text" &&
				typeof (part as { text?: unknown }).text === "string",
		)
		.map((part) => part.text)
		.join("");
};

export const buildCorrectedContent = (
	message: MessageDoc,
	correctedText: string,
): string | ContentPart[] => {
	const content = message.message?.content;
	if (typeof content === "string") return correctedText;
	if (!Array.isArray(content)) return [{ type: "text", text: correctedText }];

	let textReplaced = false;
	const parts = (content as ContentPart[]).map((part) => {
		if (part.type !== "text") return part;
		if (textReplaced) return { ...part, text: "" };
		textReplaced = true;
		return { ...part, text: correctedText };
	});

	if (!textReplaced) {
		return [{ type: "text", text: correctedText }, ...parts];
	}
	return parts;
};
