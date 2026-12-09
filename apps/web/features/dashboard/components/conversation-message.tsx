"use client";

import type { UIMessage } from "@convex-dev/agent";
import type { Id } from "@workspace/backend/types";
import {
	AIMessage,
	AIMessageContent,
	Badge,
	GroundedAnswer,
	getAnswerCitations,
	getAnswerConsistency,
} from "@workspace/ui";
import { cn } from "@workspace/ui/lib/utils";
import { formatMessageTime, getAuthorLabel } from "../lib/message-meta";
import { OperatorAuditDrawer } from "./operator-audit-drawer";

export const ConversationMessage = ({
	conversationId,
	message,
}: {
	conversationId: Id<"conversations">;
	message: UIMessage;
}) => {
	const isAssistant = message.role === "assistant";

	return (
		<AIMessage from={message.role === "user" ? "assistant" : "user"}>
			<div
				className={cn(
					"flex max-w-[82%] flex-col gap-1.5",
					isAssistant && "items-end",
				)}
			>
				<div className="flex items-center gap-2 text-[10px] text-ink-subtle">
					<Badge
						className="border-hairline px-1.5 py-0 text-[10px]"
						variant="secondary"
					>
						{getAuthorLabel(message)}
					</Badge>
					<time
						className="tabular-nums"
						dateTime={new Date(message._creationTime).toISOString()}
					>
						{formatMessageTime(message._creationTime)}
					</time>
				</div>
				<AIMessageContent className="shadow-none">
					<GroundedAnswer
						citations={isAssistant ? getAnswerCitations(message.parts) : []}
						consistency={
							isAssistant ? getAnswerConsistency(message.parts) : null
						}
						text={message.text}
					/>
				</AIMessageContent>
				{isAssistant && (
					<OperatorAuditDrawer
						conversationId={conversationId}
						createdAt={message._creationTime}
						messageId={message.id}
						parts={message.parts}
						text={message.text}
					/>
				)}
			</div>
		</AIMessage>
	);
};
