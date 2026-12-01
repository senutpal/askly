export type FaqDraft = { id: string; question: string; answer: string };
export type FaqField = "question" | "answer";

export const createFaqId = (): string => globalThis.crypto.randomUUID();

export const isFaqComplete = (faq: FaqDraft): boolean =>
	faq.question.trim().length > 0 && faq.answer.trim().length > 0;
