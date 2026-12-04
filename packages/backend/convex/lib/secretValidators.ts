import { type Infer, v } from "convex/values";
import { instagramCredentialsValidator } from "./instagramValidators";
import { whatsAppCredentialsValidator } from "./whatsappValidators";

export const vapiCredentialsValidator = v.object({
	privateApiKey: v.string(),
	publicApiKey: v.string(),
});

export type VapiCredentials = Infer<typeof vapiCredentialsValidator>;

export const secretValidator = v.union(
	v.string(),
	vapiCredentialsValidator,
	whatsAppCredentialsValidator,
	instagramCredentialsValidator,
);

export type Secret = Infer<typeof secretValidator>;

export const isVapiCredentials = (value: unknown): value is VapiCredentials => {
	if (typeof value !== "object" || value === null) {
		return false;
	}

	return (
		"privateApiKey" in value &&
		typeof value.privateApiKey === "string" &&
		value.privateApiKey.trim().length > 0 &&
		"publicApiKey" in value &&
		typeof value.publicApiKey === "string" &&
		value.publicApiKey.trim().length > 0
	);
};
