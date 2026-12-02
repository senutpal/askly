import type { UserIdentity } from "convex/server";
import { type Infer, v } from "convex/values";

export const auditActorValidator = v.object({
	subject: v.string(),
	name: v.optional(v.string()),
	email: v.optional(v.string()),
});

export const auditEventFields = {
	organizationId: v.string(),
	action: v.union(
		v.literal("widgetSettings.upsert"),
		v.literal("aiSettings.save"),
		v.literal("aiSettings.grounding"),
		v.literal("aiSettings.removeKey"),
		v.literal("secrets.upsert"),
		v.literal("plugins.remove"),
		v.literal("webhookEndpoints.upsert"),
		v.literal("webhookEndpoints.remove"),
		v.literal("message.correction"),
		v.literal("ruleCard.create"),
		v.literal("ruleCard.edit"),
		v.literal("ruleCard.publish"),
		v.literal("ruleCard.archive"),
		v.literal("ruleCard.restore"),
	),
	actor: auditActorValidator,
	target: v.optional(v.string()),
	before: v.optional(v.string()),
	after: v.optional(v.string()),
	metadata: v.optional(v.record(v.string(), v.any())),
};

export const auditEventValidator = v.object(auditEventFields);

export type AuditEvent = Infer<typeof auditEventValidator>;

export const auditActorFromIdentity = (identity: UserIdentity) => ({
	subject: identity.subject,
	...(identity.name ? { name: identity.name } : {}),
	...(identity.email ? { email: identity.email } : {}),
});
