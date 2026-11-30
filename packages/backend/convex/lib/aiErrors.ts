import { APICallError, LoadAPIKeyError, RetryError } from "ai";
import { ConvexError } from "convex/values";
import { type ErrorCode, ErrorCodes } from "./errors";

export type ProviderFailure = {
	code: ErrorCode;
	message: string;
};

const statusFailure = (statusCode: number): ProviderFailure | null => {
	if (statusCode === 401 || statusCode === 403) {
		return {
			code: ErrorCodes.INVALID_API_KEY,
			message: "The provider rejected the API key.",
		};
	}

	if (statusCode === 404) {
		return {
			code: ErrorCodes.MODEL_NOT_FOUND,
			message: "The selected model is not available for this provider.",
		};
	}

	if (statusCode === 429) {
		return {
			code: ErrorCodes.RATE_LIMITED,
			message: "The provider is rate limiting requests. Try again shortly.",
		};
	}

	if (statusCode >= 500) {
		return {
			code: ErrorCodes.PROVIDER_UNAVAILABLE,
			message: "The provider is temporarily unavailable. Try again shortly.",
		};
	}

	if (statusCode >= 400) {
		return {
			code: ErrorCodes.REQUEST_REJECTED,
			message:
				"The provider rejected the request. Check the model and base URL.",
		};
	}

	return null;
};

export const describeProviderFailure = (error: unknown): ProviderFailure => {
	if (RetryError.isInstance(error)) {
		return describeProviderFailure(error.lastError);
	}

	if (APICallError.isInstance(error) && error.statusCode) {
		const failure = statusFailure(error.statusCode);

		if (failure) {
			return failure;
		}
	}

	if (LoadAPIKeyError.isInstance(error)) {
		return {
			code: ErrorCodes.MISSING_API_KEY,
			message: "No API key was provided.",
		};
	}

	return {
		code: ErrorCodes.CONNECTION_FAILED,
		message:
			"Could not reach the provider. Check the API key, model, and base URL.",
	};
};

const isProviderFailure = (data: unknown): data is ProviderFailure =>
	typeof data === "object" &&
	data !== null &&
	"code" in data &&
	typeof data.code === "string" &&
	"message" in data &&
	typeof data.message === "string";

export const providerFailure = (error: unknown): ProviderFailure => {
	if (error instanceof ConvexError && isProviderFailure(error.data)) {
		return error.data;
	}

	return describeProviderFailure(error);
};

export const chatFailureError = (
	error: unknown,
): ConvexError<ProviderFailure> =>
	new ConvexError<ProviderFailure>(providerFailure(error));
