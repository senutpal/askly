import {
	ResizableHandle,
	ResizablePanel,
	ResizablePanelGroup,
} from "@workspace/ui";
import { ConversationsPanel } from "../conversations-panel";

export const ConversationsLayout = ({
	children,
}: {
	children: React.ReactNode;
}) => {
	return (
		<ResizablePanelGroup
			className="h-full flex-1 bg-canvas"
			direction="horizontal"
		>
			<ResizablePanel
				className="min-w-0"
				defaultSize={30}
				maxSize={40}
				minSize={20}
			>
				<ConversationsPanel />
			</ResizablePanel>

			<ResizableHandle className="bg-hairline" />

			<ResizablePanel
				className="min-w-0 bg-canvas"
				defaultSize={70}
				minSize={30}
			>
				{children}
			</ResizablePanel>
		</ResizablePanelGroup>
	);
};
