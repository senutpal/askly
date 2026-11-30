export async function register() {
	if (process.env.NEXT_RUNTIME !== "nodejs") {
		return;
	}

	const { validateEnv, widgetEnvSchema } = await import(
		"@workspace/shared/config"
	);
	validateEnv(widgetEnvSchema, process.env);
}
