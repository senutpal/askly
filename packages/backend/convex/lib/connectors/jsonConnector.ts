import { appError, ErrorCodes } from "../errors";
import {
	decodeSourceText,
	encodeSourceText,
	type KnowledgeConnector,
	type KnowledgeIngestRequest,
	type NormalizedKnowledgeDocument,
	requireSourceText,
	visibilityFor,
} from "../knowledgeIngest";

export const jsonConnector: KnowledgeConnector = {
	kind: "json",
	revisionSourceType: "upload",
	normalize(request: KnowledgeIngestRequest): NormalizedKnowledgeDocument {
		const bytes = request.bytes ?? encodeSourceText(request.text ?? "");
		const raw = requireSourceText(
			decodeSourceText(request.bytes, request.text),
			"JSON source",
		);
		let parsed: unknown;
		try {
			parsed = JSON.parse(raw);
		} catch {
			throw appError(ErrorCodes.BAD_REQUEST, "JSON source is invalid");
		}
		const key = request.key ?? request.filename;
		return {
			key,
			title: request.title ?? key,
			filename: request.filename,
			text: JSON.stringify(parsed, null, 2),
			bytes,
			mimeType: "application/json",
			category: request.category ?? null,
			visibility: visibilityFor(request),
			sourceType: "upload",
			...(request.sourceUrl ? { sourceUrl: request.sourceUrl } : {}),
		};
	},
};
