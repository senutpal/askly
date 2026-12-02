import { v } from "convex/values";

export const PEDAGOGY_MODES = ["simpler", "steps", "define"] as const;
export type PedagogyMode = (typeof PEDAGOGY_MODES)[number];

export const pedagogyValidator = v.union(
	v.literal("simpler"),
	v.literal("steps"),
	v.literal("define"),
);

const MODE_INSTRUCTIONS: Record<PedagogyMode, string> = {
	simpler:
		"The visitor asked for a simpler explanation of the answer provided in this message. Restate the same information in plain words and short sentences. Explain jargon in everyday language without changing the meaning.",
	steps:
		"The visitor asked for the answer provided in this message as steps. Present the same information as a short, ordered list of actions. Keep each step tied to the document facts.",
	define:
		"The visitor asked for definitions. Identify the key terms in the answer provided in this message and define each one briefly in plain words, using only the document facts.",
};

export const buildPedagogyInstructions = (
	mode: PedagogyMode | null | undefined,
): string | undefined => {
	if (!mode) return undefined;
	return [
		"## Pedagogy Request",
		MODE_INSTRUCTIONS[mode],
		"Rephrase only the answer provided in this message and reuse the same document facts. Do not answer anew, do not retrieve or add new facts, guarantees, or advice the documents do not support. Keep the numbered source markers with the claims they support. If the documents do not cover a detail, leave it out and offer human support.",
	].join("\n");
};
