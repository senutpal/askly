import type { Instrumentation } from "next";

import { describeError, logger } from "./lib/logger";

export async function register() {
	if (process.env.NEXT_RUNTIME !== "nodejs") {
		return;
	}

	const { webEnvSchema, validateEnv } = await import(
		"@workspace/shared/config/env"
	);
	validateEnv(webEnvSchema, process.env);
	logger.info("web instrumentation registered", {
		runtime: "nodejs",
		environment: process.env.NODE_ENV ?? "unknown",
	});
}

export const onRequestError: Instrumentation.onRequestError = (
	error,
	request,
	context,
) => {
	const digest =
		error instanceof Error &&
		"digest" in error &&
		typeof error.digest === "string"
			? error.digest
			: undefined;

	logger.error("unhandled server error", {
		error: describeError(error),
		digest,
		path: request.path,
		method: request.method,
		routePath: context.routePath,
		routeType: context.routeType,
	});
};
