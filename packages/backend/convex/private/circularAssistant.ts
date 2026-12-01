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

const parseFaqList = (raw: string): Faq[] => {
	const start = raw.indexOf("[");
	const end = raw.lastIndexOf("]");
	if (start === -1 || end === -1 || end <= start) {
		throw new ConvexError({
			code: ErrorCodes.BAD_REQUEST,
			message: "Invalid FAQ response",
		});
	}
	const parsed = JSON.parse(raw.slice(start, end + 1));
	if (!Array.isArray(parsed)) {
		throw new ConvexError({
			code: ErrorCodes.BAD_REQUEST,
			message: "Invalid FAQ response",
		});
	}
	return parsed
		.map((item) => ({
			question: String(item?.question ?? "").trim(),
			answer: String(item?.answer ?? "").trim(),
		}))
		.filter((item) => item.question.length > 0 && item.answer.length > 0);
};

const parseTranslations = (raw: string, fallback: Faq): Record<string, Faq> => {
	const start = raw.indexOf("{");
	const end = raw.lastIndexOf("}");
	if (start === -1 || end === -1 || end <= start) {
		return { en: fallback };
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw.slice(start, end + 1));
	} catch {
		return { en: fallback };
	}
	if (typeof parsed !== "object" || parsed === null) {
		return { en: fallback };
	}
	const result: Record<string, Faq> = { en: fallback };
	for (const code of SUPPORTED_LANGUAGE_CODES) {
		const value = (parsed as Record<string, unknown>)[code];
		if (typeof value === "object" && value !== null) {
			const question = String(
				(value as { question?: unknown }).question ?? "",
			).trim();
			const answer = String(
				(value as { answer?: unknown }).answer ?? "",
			).trim();
			if (question && answer) {
				result[code] = { question, answer };
			}
		}
	}
	return result;
};

export const proposeFaqs = authedAction({
	args: {
		bytes: v.bytes(),
		filename: v.string(),
		mimeType: v.string(),
	},
	returns: v.object({
		text: v.string(),
		faqs: v.array(v.object({ question: v.string(), answer: v.string() })),
	}),
	handler: async (ctx, args) => {
		if (args.bytes.byteLength > MAX_FILE_BYTES) {
			throw fileTooLargeError();
		}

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

		const result = await generateText({
			model,
			system:
				"You convert an organizational circular into concise FAQ entries. Return only a JSON array of objects with question and answer fields.",
			messages: [
				{
					role: "user",
					content: `Document text:\n${text.slice(0, 12000)}\n\nPropose FAQ entries.`,
				},
			],
		});

		const faqs = parseFaqList(result.text);

		return { text, faqs };
	},
});

export const approveFaqs = authedAction({
	args: {
		faqs: v.array(v.object({ question: v.string(), answer: v.string() })),
		isPublic: v.optional(v.boolean()),
	},
	returns: v.object({ created: v.number() }),
	handler: async (ctx, args) => {
		const { rag, namespace } = await createOrganizationRAG(ctx, ctx.orgId);
		const { model } = await getOrganizationLanguageModel(ctx, ctx.orgId);

		let created = 0;

		for (let index = 0; index < args.faqs.length; index += 1) {
			const faq = args.faqs[index];
			if (!faq) continue;

			const translationResult = await generateText({
				model,
				system:
					"Translate the FAQ into each supported language. Return only a JSON object mapping language code to {question, answer}.",
				messages: [
					{
						role: "user",
						content: `Supported languages: ${SUPPORTED_LANGUAGE_CODES.join(", ")}\nFAQ:\n${JSON.stringify(faq)}`,
					},
				],
			});

			const translations = parseTranslations(translationResult.text, faq);

			const lines: string[] = [];
			for (const code of SUPPORTED_LANGUAGE_CODES) {
				const value = translations[code];
				if (value) {
					lines.push(`[${code}] Q: ${value.question}\nA: ${value.answer}`);
				}
			}
			const text = lines.join("\n\n");

			const bytes = new TextEncoder().encode(text).buffer as ArrayBuffer;
			const blob = new Blob([bytes], { type: "text/plain" });
			const storageId = await ctx.storage.store(blob);
			const contentHash = await contentHashFromArrayBuffer(bytes);
			const filename = `circular-faq-${index + 1}.txt`;

			try {
				const result = await rag.add(ctx, {
					namespace,
					text,
					key: filename,
					metadata: {
						storageId,
						uploadedBy: ctx.orgId,
						filename,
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
