export async function register() {
	if (process.env.NEXT_RUNTIME !== "nodejs") {
		return;
	}

	const { validateEnv, widgetEnvSchema } = await import(
		"@workspace/shared/config/env"
	);
	validateEnv(widgetEnvSchema, process.env);
}
