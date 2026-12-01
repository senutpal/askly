import { type Infer, v } from "convex/values";

export const whatsAppCredentialsValidator = v.object({
	accessToken: v.string(),
	phoneNumberId: v.string(),
});

export type WhatsAppCredentials = Infer<typeof whatsAppCredentialsValidator>;

export const isWhatsAppCredentials = (
	value: unknown,
): value is WhatsAppCredentials => {
	if (typeof value !== "object" || value === null) {
		return false;
	}

	return (
		"accessToken" in value &&
		typeof value.accessToken === "string" &&
		value.accessToken.length > 0 &&
		"phoneNumberId" in value &&
		typeof value.phoneNumberId === "string" &&
		value.phoneNumberId.length > 0
	);
};
