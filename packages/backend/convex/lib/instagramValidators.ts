import { type Infer, v } from "convex/values";

export const instagramCredentialsValidator = v.object({
	accessToken: v.string(),
	accountId: v.string(),
});

export type InstagramCredentials = Infer<typeof instagramCredentialsValidator>;

export const isInstagramCredentials = (
	value: unknown,
): value is InstagramCredentials => {
	if (typeof value !== "object" || value === null) {
		return false;
	}

	return (
		"accessToken" in value &&
		typeof value.accessToken === "string" &&
		value.accessToken.length > 0 &&
		"accountId" in value &&
		typeof value.accountId === "string" &&
		value.accountId.length > 0
	);
};
