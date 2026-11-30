import type { MessageDoc } from "@convex-dev/agent";
import { vMessageDoc } from "@convex-dev/agent/validators";
import { type Validator, v } from "convex/values";

export const paginationResultValidator = <
	Item extends Validator<unknown, "required", string>,
>(
	item: Item,
) =>
	v.object({
		page: v.array(item),
		isDone: v.boolean(),
		continueCursor: v.string(),
		splitCursor: v.optional(v.union(v.string(), v.null())),
		pageStatus: v.optional(
			v.union(
				v.literal("SplitRecommended"),
				v.literal("SplitRequired"),
				v.null(),
			),
		),
	});

export const messagePaginationValidator =
	paginationResultValidator(vMessageDoc);

export const toLastMessage = (message: MessageDoc) => {
	const agentName = message.agentName;

	return {
		text: message.text ?? "",
		role: message.message?.role ?? "assistant",
		at: message._creationTime,
		...(agentName ? { agentName } : {}),
	};
};
