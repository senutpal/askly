import { createTool } from "@convex-dev/agent";
import { z } from "zod";
import { internal } from "../../../_generated/api";
import { supportAgent } from "../agents/supportAgent";

export const escalateConversation = createTool({
	description: "Escalate a Conversation",
	args: z.object({}),
	handler: async (ctx) => {
		if (!ctx.threadId) {
			return "Missing Thread Id";
		}

		await ctx.runMutation(internal.system.conversations.escalate, {
			threadId: ctx.threadId,
		});

		await supportAgent.saveMessage(ctx, {
			threadId: ctx.threadId,
			message: {
				role: "assistant",
				content: "Conversation Escalated to a human operator",
			},
		});

		await ctx.scheduler.runAfter(0, internal.system.handoffPackets.generate, {
			threadId: ctx.threadId,
		});
		return "Conversation Escalated";
	},
});
