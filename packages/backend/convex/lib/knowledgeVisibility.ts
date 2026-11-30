export const PUBLIC_KNOWLEDGE_VISIBILITY = "public" as const;
export const INTERNAL_KNOWLEDGE_VISIBILITY = "internal" as const;

export type KnowledgeVisibility =
	| typeof PUBLIC_KNOWLEDGE_VISIBILITY
	| typeof INTERNAL_KNOWLEDGE_VISIBILITY;

export const knowledgeVisibility = (isPublic: boolean): KnowledgeVisibility =>
	isPublic ? PUBLIC_KNOWLEDGE_VISIBILITY : INTERNAL_KNOWLEDGE_VISIBILITY;

export const isPublicKnowledge = (
	metadata: Record<string, unknown> | undefined,
): boolean => metadata?.visibility === PUBLIC_KNOWLEDGE_VISIBILITY;
