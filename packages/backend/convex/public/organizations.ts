import { createClerkClient } from "@clerk/backend";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { action } from "../_generated/server";
import { RATE_LIMITS } from "../lib/rateLimit";
import { organizationValidationValidator } from "../lib/validators";

type ValidationResult = { valid: boolean; reason?: string };

const VERIFICATION_FAILED: ValidationResult = {
	valid: false,
	reason: "Unable to verify organization configuration",
};

export const validate = action({
	args: {
		organizationId: v.string(),
	},
	returns: organizationValidationValidator,
	handler: async (ctx, args): Promise<ValidationResult> => {
		await ctx.runMutation(internal.system.rateLimit.consume, {
			key: `org-validation:${args.organizationId}`,
			limit: RATE_LIMITS.orgValidation.limit,
			windowMs: RATE_LIMITS.orgValidation.windowMs,
		});

		const secretKey = process.env.CLERK_SECRET_KEY;
		if (!secretKey) {
			return VERIFICATION_FAILED;
		}

		try {
			const clerkClient = createClerkClient({ secretKey });
			await clerkClient.organizations.getOrganization({
				organizationId: args.organizationId,
			});
			return { valid: true };
		} catch {
			return VERIFICATION_FAILED;
		}
	},
});
