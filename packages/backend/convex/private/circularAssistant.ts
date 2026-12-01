import { contentHashFromArrayBuffer } from "@convex-dev/rag";
import { generateText } from "ai";
import { ConvexError, v } from "convex/values";
import { ErrorCodes } from "../lib/errors";
import { extractTextContent } from "../lib/extractTextContent";
import { authedAction } from "../lib/functions";
import { knowledgeVisibility } from "../lib/knowledgeVisibility";
import { SUPPORTED_LANGUAGE_CODES } from "../lib/languageDetection";
import { fileTooLargeError, MAX_FILE_BYTES } from "../lib/uploadLimits";
import { getOrganizationLanguageModel } from "../system/ai/config";
import { createOrganizationRAG } from "../system/ai/rag";

type Faq = { question: string; answer: string };

type ApproveFaq = { faqId: string; question: string; answer: string };

const invalidFaq = (): never => {
	throw new ConvexError({
		code: ErrorCodes.BAD_REQUEST,
		message: "Invalid FAQ response",
	});
};

const incompleteFaq = (message: string): never => {
	throw new ConvexError({ code: ErrorCodes.BAD_REQUEST, message });
};

const parseFaqList = (raw: string): Faq[] => {
	const start = raw.indexOf("[");
	const end = raw.lastIndexOf("]");
	if (start === -1 || end === -1 || end <= start) invalidFaq();

	let parsed: unknown;
	try {
		parsed = JSON.parse(raw.slice(start, end + 1));
	} catch {
		invalidFaq();
	}
	if (!Array.isArray(parsed)) {
		throw new ConvexError({
			code: ErrorCodes.BAD_REQUEST,
			message: "Invalid FAQ response",
		});
	}

	const list: unknown[] = parsed;
	return list
		.map((item: unknown): Faq => {
			const source =
				typeof item === "object" && item !== null
					? (item as { question?: unknown; answer?: unknown })
					: {};
			return {
				question: String(source.question ?? "").trim(),
				answer: String(source.answer ?? "").trim(),
			};
		})
		.filter((item: Faq) => item.question.length > 0 && item.answer.length > 0);
};

const parseTranslations = (raw: string): Record<string, Faq> | null => {
	const start = raw.indexOf("{");
	const end = raw.lastIndexOf("}");
	if (start === -1 || end === -1 || end <= start) return null;

	let parsed: unknown;
	try {
		parsed = JSON.parse(raw.slice(start, end + 1));
	} catch {
		return null;
	}
	if (typeof parsed !== "object" || parsed === null) return null;

	const result: Record<string, Faq> = {};
	for (const code of SUPPORTED_LANGUAGE_CODES) {
		const value = (parsed as Record<string, unknown>)[code];
		if (typeof value !== "object" || value === null) return null;

		const question = String(
			(value as { question?: unknown }).question ?? "",
		).trim();
		const answer = String((value as { answer?: unknown }).answer ?? "").trim();
		if (!question || !answer) return null;
		result[code] = { question, answer };
	}

	return result;
};

const sanitizeKey = (value: string): string =>
	value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "x";

export const proposeFaqs = authedAction({
	args: {
		bytes: v.bytes(),
		filename: v.string(),
		mimeType: v.string(),
	},
	returns: v.object({
		text: v.string(),
		faqs: v.array(v.object({ question: v.string(), answer: v.string() })),
		truncated: v.boolean(),
		circularId: v.string(),
		organizationId: v.string(),
	}),
	handler: async (ctx, args) => {
		if (args.bytes.byteLength > MAX_FILE_BYTES) throw fileTooLargeError();

		const blob = new Blob([args.bytes], { type: args.mimeType });
		const storageId = await ctx.storage.store(blob);

		let text: string;
		try {
			text = await extractTextContent(ctx, {
				storageId,
				filename: args.filename,
				bytes: args.bytes,
				mimeType: args.mimeType,
				organizationId: ctx.orgId,
			});
		} finally {
			await ctx.storage.delete(storageId);
		}

		const { model } = await getOrganizationLanguageModel(ctx, ctx.orgId);
		const processedText = text.slice(0, 12000);
		const truncated = processedText.length < text.length;

		const result = await generateText({
			model,
			system:
				"You convert an organizational circular into concise FAQ entries. Return only a JSON array of objects with question and answer fields.",
			messages: [
				{
					role: "user",
					content: `Document text:\n${processedText}\n\nPropose FAQ entries.`,
				},
			],
		});

		return {
			text,
			faqs: parseFaqList(result.text),
			truncated,
			circularId: crypto.randomUUID(),
			organizationId: ctx.orgId,
		};
	},
});

export const approveFaqs = authedAction({
	args: {
		circularId: v.string(),
		organizationId: v.string(),
		faqs: v.array(
			v.object({
				faqId: v.string(),
				question: v.string(),
				answer: v.string(),
			}),
		),
		isPublic: v.optional(v.boolean()),
	},
	returns: v.object({ created: v.number() }),
	handler: async (ctx, args) => {
		const circularId = args.circularId.trim();
		const organizationId = args.organizationId.trim();
		const faqs: ApproveFaq[] = args.faqs.map((faq) => ({
			faqId: faq.faqId.trim(),
			question: faq.question.trim(),
			answer: faq.answer.trim(),
		}));

		if (!circularId) incompleteFaq("Missing circular id");
		if (!organizationId || organizationId !== ctx.orgId) {
			incompleteFaq("Draft belongs to a different organization");
		}
		if (faqs.length === 0) incompleteFaq("No FAQs to approve");
		if (faqs.some((faq) => !faq.faqId || !faq.question || !faq.answer)) {
			incompleteFaq("FAQ question and answer must be non-blank");
		}

		const { rag, namespace } = await createOrganizationRAG(ctx, ctx.orgId);
		const { model } = await getOrganizationLanguageModel(ctx, ctx.orgId);

		let created = 0;

		for (const faq of faqs) {
			const translationResult = await generateText({
				model,
				system:
					"Translate the FAQ into each supported language. Return only a JSON object mapping language code to {question, answer}. Every supported language must have a non-blank question and answer.",
				messages: [
					{
						role: "user",
						content: `Supported languages: ${SUPPORTED_LANGUAGE_CODES.join(", ")}\nFAQ:\n${JSON.stringify(faq)}`,
					},
				],
			});

			const translations = parseTranslations(translationResult.text);
			if (!translations) {
				throw new ConvexError({
					code: ErrorCodes.BAD_REQUEST,
					message: "Incomplete translations for FAQ",
				});
			}

			const lines: string[] = [];
			for (const code of SUPPORTED_LANGUAGE_CODES) {
				const value = translations[code];
				if (value) {
					lines.push(`[${code}] Q: ${value.question}\nA: ${value.answer}`);
				}
			}
			if (lines.length !== SUPPORTED_LANGUAGE_CODES.length) {
				incompleteFaq("Incomplete translations for FAQ");
			}

			const text = lines.join("\n\n");
			const bytes = new TextEncoder().encode(text).buffer as ArrayBuffer;
			const blob = new Blob([bytes], { type: "text/plain" });
			const storageId = await ctx.storage.store(blob);
			const contentHash = await contentHashFromArrayBuffer(bytes);
			const key = `circular-${sanitizeKey(circularId)}-faq-${sanitizeKey(faq.faqId)}.txt`;

			try {
				const result = await rag.add(ctx, {
					namespace,
					text,
					key,
					metadata: {
						storageId,
						uploadedBy: ctx.orgId,
						filename: key,
						category: "circular-faq",
						visibility: knowledgeVisibility(args.isPublic === true),
					},
					contentHash,
				});

				if (result.created) {
					created += 1;
				} else {
					await ctx.storage.delete(storageId);
				}
			} catch (error) {
				await ctx.storage.delete(storageId);
				throw error;
			}
		}

		return { created };
	},
});
