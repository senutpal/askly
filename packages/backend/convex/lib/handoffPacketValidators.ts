import { type Infer, v } from "convex/values";

export const handoffCitationValidator = v.object({
	id: v.string(),
	title: v.string(),
	snippet: v.string(),
	page: v.optional(v.string()),
	url: v.optional(v.string()),
});

export const handoffPacketValidator = v.object({
	_id: v.id("handoffPackets"),
	_creationTime: v.number(),
	organizationId: v.string(),
	conversationId: v.id("conversations"),
	threadId: v.string(),
	transcript: v.string(),
	intentKey: v.string(),
	intentLabel: v.string(),
	citations: v.array(handoffCitationValidator),
	draftReply: v.string(),
	draftEdited: v.optional(v.boolean()),
	createdAt: v.number(),
	updatedAt: v.number(),
});

export type HandoffCitation = Infer<typeof handoffCitationValidator>;
export type HandoffPacket = Infer<typeof handoffPacketValidator>;
