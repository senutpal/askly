import type { Doc, Id } from "../_generated/dataModel";

export interface ContributorTarget {
	organizationId: string;
	conversationId?: Id<"conversations">;
	threadId?: string;
}

export type UnansweredContributor = Doc<"unansweredQuestionContributors">;

export const contributorKeyOf = (
	conversationId: Id<"conversations"> | undefined,
	threadId: string | undefined,
): string | null => {
	if (threadId) return `thread:${threadId}`;
	if (conversationId) return `conversation:${conversationId}`;
	return null;
};

export const matchesContributorTarget = (
	row: Pick<
		UnansweredContributor,
		"organizationId" | "conversationId" | "threadId"
	>,
	target: ContributorTarget,
): boolean => {
	if (row.organizationId !== target.organizationId) return false;
	if (
		target.conversationId !== undefined &&
		row.conversationId === target.conversationId
	) {
		return true;
	}
	return target.threadId !== undefined && row.threadId === target.threadId;
};

export const matchesLegacyTarget = (
	row: Pick<
		Doc<"unansweredQuestions">,
		"organizationId" | "conversationId" | "threadId"
	>,
	target: ContributorTarget,
): boolean => {
	if (row.organizationId !== target.organizationId) return false;
	if (
		target.conversationId !== undefined &&
		row.conversationId === target.conversationId
	) {
		return true;
	}
	return target.threadId !== undefined && row.threadId === target.threadId;
};
