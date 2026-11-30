import { ConvexError } from "convex/values";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES_PER_ORG = 500;

export type UploadLimitFailure = {
	code: "FILE_TOO_LARGE" | "FILE_COUNT_EXCEEDED";
	message: string;
	limit: number;
};

export const fileTooLargeError = (): ConvexError<UploadLimitFailure> =>
	new ConvexError<UploadLimitFailure>({
		code: "FILE_TOO_LARGE",
		message: "File exceeds the maximum allowed size.",
		limit: MAX_FILE_BYTES,
	});

export const fileCountExceededError = (): ConvexError<UploadLimitFailure> =>
	new ConvexError<UploadLimitFailure>({
		code: "FILE_COUNT_EXCEEDED",
		message: "Knowledge base file limit reached for this organization.",
		limit: MAX_FILES_PER_ORG,
	});
