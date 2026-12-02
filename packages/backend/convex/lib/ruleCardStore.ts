import type { Id } from "../_generated/dataModel";
import type { DatabaseReader } from "../_generated/server";
import type { RuleCardVersion } from "./ruleCardValidators";

type Doc = {
	_id: string;
	_creationTime: number;
	organizationId: string;
	ruleCardId: Id<"ruleCards">;
	cardKey: string;
	versionNumber: number;
	status: RuleCardVersion["status"];
	title: string;
	matching: RuleCardVersion["matching"];
	action: RuleCardVersion["action"];
	priority: number;
	department?: string;
	provenance?: RuleCardVersion["provenance"];
	createdBy: string;
	createdAt: number;
	publishedBy?: string;
	publishedAt?: number;
	archivedBy?: string;
	archivedAt?: number;
	restoredFromVersionNumber?: number;
	restoredFromVersionId?: string;
};

export function toVersion(doc: Doc): RuleCardVersion {
	return {
		_id: doc._id,
		_creationTime: doc._creationTime,
		organizationId: doc.organizationId,
		ruleCardId: doc.ruleCardId,
		cardKey: doc.cardKey,
		versionNumber: doc.versionNumber,
		status: doc.status,
		title: doc.title,
		matching: doc.matching,
		action: doc.action,
		priority: doc.priority,
		...(doc.department === undefined ? {} : { department: doc.department }),
		...(doc.provenance === undefined ? {} : { provenance: doc.provenance }),
		createdBy: doc.createdBy,
		createdAt: doc.createdAt,
		...(doc.publishedBy === undefined ? {} : { publishedBy: doc.publishedBy }),
		...(doc.publishedAt === undefined ? {} : { publishedAt: doc.publishedAt }),
		...(doc.archivedBy === undefined ? {} : { archivedBy: doc.archivedBy }),
		...(doc.archivedAt === undefined ? {} : { archivedAt: doc.archivedAt }),
		...(doc.restoredFromVersionNumber === undefined
			? {}
			: { restoredFromVersionNumber: doc.restoredFromVersionNumber }),
		...(doc.restoredFromVersionId === undefined
			? {}
			: { restoredFromVersionId: doc.restoredFromVersionId }),
	};
}

export async function findCardByKey(
	db: DatabaseReader,
	organizationId: string,
	cardKey: string,
) {
	return await db
		.query("ruleCards")
		.withIndex("by_organization_and_key", (q) =>
			q.eq("organizationId", organizationId).eq("cardKey", cardKey),
		)
		.unique();
}

export async function listCards(db: DatabaseReader, organizationId: string) {
	return await db
		.query("ruleCards")
		.withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
		.collect();
}

export async function listVersions(
	db: DatabaseReader,
	ruleCardId: Id<"ruleCards">,
): Promise<RuleCardVersion[]> {
	const docs = await db
		.query("ruleCardVersions")
		.withIndex("by_card", (q) => q.eq("ruleCardId", ruleCardId))
		.collect();
	return docs
		.map((doc) => toVersion(doc as unknown as Doc))
		.sort((a, b) => a.versionNumber - b.versionNumber);
}

export async function findVersionByNumber(
	db: DatabaseReader,
	ruleCardId: Id<"ruleCards">,
	versionNumber: number,
): Promise<RuleCardVersion | null> {
	const doc = await db
		.query("ruleCardVersions")
		.withIndex("by_card_and_version", (q) =>
			q.eq("ruleCardId", ruleCardId).eq("versionNumber", versionNumber),
		)
		.unique();
	return doc ? toVersion(doc as unknown as Doc) : null;
}
