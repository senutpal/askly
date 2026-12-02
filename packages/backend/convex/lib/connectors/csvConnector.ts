import {
	decodeSourceText,
	encodeSourceText,
	type KnowledgeConnector,
	type KnowledgeIngestRequest,
	type NormalizedKnowledgeDocument,
	requireSourceText,
	visibilityFor,
} from "../knowledgeIngest";

export const csvConnector: KnowledgeConnector = {
	kind: "csv",
	revisionSourceType: "upload",
	normalize(request: KnowledgeIngestRequest): NormalizedKnowledgeDocument {
		const bytes = request.bytes ?? encodeSourceText(request.text ?? "");
		const text = requireSourceText(
			decodeSourceText(request.bytes, request.text),
			"CSV source",
		);
		const key = request.key ?? request.filename;
		return {
			key,
			title: request.title ?? key,
			filename: request.filename,
			text,
			bytes,
			mimeType: "text/csv",
			category: request.category ?? null,
			visibility: visibilityFor(request),
			sourceType: "upload",
			...(request.sourceUrl ? { sourceUrl: request.sourceUrl } : {}),
		};
	},
};
