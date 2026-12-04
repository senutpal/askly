import { saveMessages } from "@convex-dev/agent";
import { vMessageDoc } from "@convex-dev/agent/validators";
import { ConvexError, v } from "convex/values";
import { components, internal } from "../_generated/api";
import { internalMutation, internalQuery } from "../_generated/server";
import { matchRuleCards } from "../lib/ruleCardMatching";

import type { RuleCardVersion } from "../lib/ruleCardValidators";
import { ruleCardMatchValidator } from "../lib/ruleCardValidators";
import { uniqueDoc } from "../lib/uniqueDoc";

export const matchPublished = internalQuery({
	args: {
		organizationId: v.string(),
		question: v.string(),
		department: v.optional(v.union(v.string(), v.null())),
	},
	returns: v.array(ruleCardMatchValidator),
	handler: async (ctx, args) => {
		const question = args.question.trim();
		if (question.length === 0) return [];
		try {
			const [published, archived] = await Promise.all([
				ctx.db
					.query("ruleCardVersions")
					.withIndex("by_organization_and_status", (q) =>
						q
							.eq("organizationId", args.organizationId)
							.eq("status", "published"),
					)
					.collect(),
				ctx.db
					.query("ruleCardVersions")
					.withIndex("by_organization_and_status", (q) =>
						q
							.eq("organizationId", args.organizationId)
							.eq("status", "archived"),
					)
					.collect(),
			]);
			const versionsByCard = new Map<string, RuleCardVersion[]>();
			for (const version of [...published, ...archived]) {
				const list = versionsByCard.get(version.ruleCardId) ?? [];
				list.push(version);
				versionsByCard.set(version.ruleCardId, list);
			}
			return matchRuleCards(versionsByCard, {
				question,
				department: args.department ?? null,
			});
		} catch {
			return [];
		}
	},
});

export const saveRuleCardAnswer = internalMutation({
	args: {
		conversationId: v.id("conversations"),
		threadId: v.string(),
		promptMessageId: v.string(),
		content: v.string(),
		match: ruleCardMatchValidator,
		escalate: v.boolean(),
		department: v.optional(v.string()),
	},
	returns: v.union(vMessageDoc, v.null()),
	handler: async (ctx, args) => {
		const conversation = await uniqueDoc(
			ctx.db
				.query("conversations")
				.withIndex("by_thread_id", (q) => q.eq("threadId", args.threadId)),
		);
		if (!conversation || conversation.status !== "unresolved") return null;

		const match = args.match;
		const { messages } = await saveMessages(ctx, components.agent, {
			threadId: args.threadId,
			promptMessageId: args.promptMessageId,
			messages: [{ role: "assistant", content: args.content }],
			metadata: [
				{
					provider: "rule-card",
					providerMetadata: {
						askly: {
							source: "ruleCard",
							ruleCardId: match.ruleCardId,
							cardKey: match.cardKey,
							versionId: match.versionId,
							versionNumber: match.versionNumber,
							priority: match.priority,
							matchScore: match.matchScore,
							matchedBy: match.matchedBy,
							citation: match.citation,
							...(match.provenance === undefined
								? {}
								: { provenance: match.provenance }),
						},
					},
				},
			],
		});
		const message = messages[0];
		if (!message) {
			throw new ConvexError({
				code: "BAD_REQUEST",
				message: "Failed to save answer",
			});
		}

		await ctx.runMutation(internal.system.conversations.updateLastMessage, {
			conversationId: conversation._id,
			text: args.content,
			role: "assistant",
			at: message._creationTime,
		});

		if (args.escalate) {
			await ctx.runMutation(internal.system.conversations.escalate, {
				threadId: args.threadId,
				...(args.department === undefined
					? {}
					: { department: args.department }),
			});
			await ctx.scheduler.runAfter(0, internal.system.handoffPackets.generate, {
				threadId: args.threadId,
			});
		}

		return message;
	},
});
