export async function register() {
	if (process.env.NEXT_RUNTIME !== "nodejs") {
		return;
	}

	const { webEnvSchema, validateEnv } = await import(
		"@workspace/shared/config/env"
	);
	validateEnv(webEnvSchema, process.env);
}
