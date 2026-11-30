import { z } from "zod";

const requiredString = (name: string) =>
	z.string(`${name} is required`).min(1, `${name} must not be empty`);

const publicUrl = (name: string) => z.url(`${name} must be a valid URL`);

export const webEnvSchema = z.object({
	NEXT_PUBLIC_CONVEX_URL: publicUrl("NEXT_PUBLIC_CONVEX_URL"),
	NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: requiredString(
		"NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
	),
	CLERK_SECRET_KEY: requiredString("CLERK_SECRET_KEY"),
});

export const widgetEnvSchema = z.object({
	NEXT_PUBLIC_CONVEX_URL: publicUrl("NEXT_PUBLIC_CONVEX_URL"),
});

export const backendEnvSchema = z.object({
	CLERK_JWT_ISSUER_DOMAIN: requiredString("CLERK_JWT_ISSUER_DOMAIN"),
	CLERK_SECRET_KEY: requiredString("CLERK_SECRET_KEY"),
	MASTER_KEY: requiredString("MASTER_KEY").min(
		32,
		"MASTER_KEY must be at least 32 characters",
	),
});

export type WebEnv = z.infer<typeof webEnvSchema>;
export type WidgetEnv = z.infer<typeof widgetEnvSchema>;
export type BackendEnv = z.infer<typeof backendEnvSchema>;

export const validateEnv = <TSchema extends z.ZodType>(
	schema: TSchema,
	source: Record<string, string | undefined>,
): z.infer<TSchema> => {
	const result = schema.safeParse(source);

	if (!result.success) {
		const issues = result.error.issues
			.map(
				(issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`,
			)
			.join("\n");
		throw new Error(`Invalid environment variables:\n${issues}`);
	}

	return result.data;
};
