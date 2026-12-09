"use client";

import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import {
	ResizableHandle,
	ResizablePanel,
	ResizablePanelGroup,
} from "@workspace/ui";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { useParams } from "next/navigation";
import { ContactPanel } from "../contact-panel";

export const ConversationIdLayout = ({
	children,
}: {
	children: React.ReactNode;
}) => {
	const params = useParams();
	const conversationId = params.conversationId as
		| Id<"conversations">
		| undefined;

	const conversation = useQuery(
		api.private.conversations.getOne,
		conversationId ? { conversationId } : "skip",
	);

	return (
		<ResizablePanelGroup
			className="h-full flex-1 bg-canvas"
			direction="horizontal"
		>
			<ResizablePanel className="min-w-0" defaultSize={60}>
				<div className="flex h-full min-w-0 flex-1 flex-col bg-canvas">
					{children}
				</div>
			</ResizablePanel>
			<ResizableHandle className="hidden bg-hairline lg:block" />
			<ResizablePanel
				className="min-w-0"
				defaultSize={40}
				maxSize={40}
				minSize={20}
			>
				<ContactPanel contactSession={conversation?.contactSession} />
			</ResizablePanel>
		</ResizablePanelGroup>
	);
};
