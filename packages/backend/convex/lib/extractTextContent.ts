import { generateText, type LanguageModel } from "ai";
import type { StorageActionWriter } from "convex/server";
import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { getProviderDefinition } from "../lib/aiProviders";
import { getOrganizationLanguageModel } from "../system/ai/config";

const SUPPORTED_IMAGE_TYPES = [
	"image/jpeg",
	"image/png",
	"image/webp",
	"image/gif",
] as const;

const mediaTypeOf = (mimeType: string) =>
	mimeType.split(";")[0]?.trim().toLowerCase() ?? "";

const SYSTEM_PROMPTS = {
	images:
		"Turn images to text. If it's a document, transcribe it. If it's not a document, describe it.",
	pdf: "You transform PDF files into text.",
	html: "You transform content into markdown format.",
};

export type ExtractTextContentArgs = {
	storageId: Id<"_storage">;
	filename: string;
	bytes?: ArrayBuffer;
	mimeType: string;
	organizationId: string;
};

type ActionStorageCtx = { storage: StorageActionWriter } & ActionCtx;

export async function extractTextContent(
	ctx: ActionStorageCtx,
	args: ExtractTextContentArgs,
): Promise<string> {
	const { storageId, filename, bytes, mimeType, organizationId } = args;
	const mediaType = mediaTypeOf(mimeType);
	const isImage = SUPPORTED_IMAGE_TYPES.some((type) => type === mediaType);
	const isPdf = mediaType.includes("pdf");

	if (isImage || isPdf) {
		const { settings, model } = await getOrganizationLanguageModel(
			ctx,
			organizationId,
		);
		const provider = getProviderDefinition(settings.provider);
		const supported = isImage ? provider.supportsImages : provider.supportsPdfs;

		if (!supported) {
			throw new ConvexError({
				code: "UNSUPPORTED_MEDIA_TYPE",
				message: `${provider.name} does not support ${isImage ? "image" : "PDF"} extraction.`,
			});
		}

		const data = await readFileBase64(ctx, storageId, bytes);

		return isImage
			? extractImageText(model, data, mediaType)
			: extractPdfText(model, data, filename);
	}

	if (mimeType.toLowerCase().includes("text")) {
		return extractTextFileContent(
			ctx,
			organizationId,
			storageId,
			bytes,
			mimeType,
		);
	}

	throw new Error(`Unsupported MIME type ${mimeType}`);
}

async function readFileBase64(
	ctx: ActionStorageCtx,
	storageId: Id<"_storage">,
	bytes: ArrayBuffer | undefined,
): Promise<string> {
	const arrayBuffer =
		bytes || (await (await ctx.storage.get(storageId))?.arrayBuffer());

	if (!arrayBuffer) {
		throw new Error("Failed to get file content");
	}

	return Buffer.from(arrayBuffer).toString("base64");
}

async function extractTextFileContent(
	ctx: ActionStorageCtx,
	organizationId: string,
	storageId: Id<"_storage">,
	bytes: ArrayBuffer | undefined,
	mimeType: string,
): Promise<string> {
	const arrayBuffer =
		bytes || (await (await ctx.storage.get(storageId))?.arrayBuffer());

	if (!arrayBuffer) {
		throw new Error("Failed to get file content");
	}

	const text = new TextDecoder().decode(arrayBuffer);

	if (mimeType.toLowerCase() !== "text/plain") {
		const { model } = await getOrganizationLanguageModel(ctx, organizationId);
		const result = await generateText({
			model,
			system: SYSTEM_PROMPTS.html,
			messages: [
				{
					role: "user",
					content: [
						{
							type: "text",
							text,
						},
						{
							type: "text",
							text: "Extract the text and print it in markdown format without explaining that you will do so.",
						},
					],
				},
			],
		});

		return result.text;
	}

	return text;
}

async function extractPdfText(
	model: LanguageModel,
	data: string,
	filename: string,
): Promise<string> {
	const result = await generateText({
		model,
		system: SYSTEM_PROMPTS.pdf,
		messages: [
			{
				role: "user",
				content: [
					{
						type: "file",
						data,
						mediaType: "application/pdf",
						filename,
					},
					{
						type: "text",
						text: "Extract the text from the PDF and print it without explaining you will do so.",
					},
				],
			},
		],
	});

	return result.text;
}

async function extractImageText(
	model: LanguageModel,
	data: string,
	mediaType: string,
): Promise<string> {
	const result = await generateText({
		model,
		system: SYSTEM_PROMPTS.images,
		messages: [
			{
				role: "user",
				content: [{ type: "image", image: data, mediaType }],
			},
		],
	});

	return result.text;
}
