import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { RuleCardContent } from "./ruleCardValidation";
import type { RuleCardVersion } from "./ruleCardValidators";

export type RuleCardMutationCtx = MutationCtx & { userId: string };

export type RuleCardDoc = {
	_id: Id<"ruleCards">;
	organizationId: string;
	cardKey: string;
	department?: string;
	updatedBy: string;
	updatedAt: number;
	latestVersionNumber: number;
};

export async function appendVersion(
	ctx: RuleCardMutationCtx,
	card: RuleCardDoc,
	versionNumber: number,
	fields: {
		status: RuleCardVersion["status"];
		content: RuleCardContent;
		publishedAt?: number;
		archivedAt?: number;
		restoredFromVersionNumber?: number;
		restoredFromVersionId?: string;
	},
) {
	const now = Date.now();
	const versionId = await ctx.db.insert("ruleCardVersions", {
		organizationId: card.organizationId,
		ruleCardId: card._id,
		cardKey: card.cardKey,
		versionNumber,
		status: fields.status,
		title: fields.content.title,
		matching: fields.content.matching,
		action: fields.content.action,
		priority: fields.content.priority,
		...(fields.content.department === undefined
			? {}
			: { department: fields.content.department }),
		...(fields.content.provenance === undefined
			? {}
			: { provenance: fields.content.provenance }),
		createdBy: ctx.userId,
		createdAt: now,
		...(fields.status === "published"
			? { publishedBy: ctx.userId, publishedAt: fields.publishedAt ?? now }
			: {}),
		...(fields.status === "archived"
			? { archivedBy: ctx.userId, archivedAt: fields.archivedAt ?? now }
			: {}),
		...(fields.restoredFromVersionNumber === undefined
			? {}
			: { restoredFromVersionNumber: fields.restoredFromVersionNumber }),
		...(fields.restoredFromVersionId === undefined
			? {}
			: { restoredFromVersionId: fields.restoredFromVersionId }),
	});
	await ctx.db.patch(card._id, {
		updatedAt: now,
		updatedBy: ctx.userId,
		latestVersionNumber: versionNumber,
		...(fields.content.department === undefined
			? { department: undefined }
			: { department: fields.content.department }),
	});
	return versionId;
}
