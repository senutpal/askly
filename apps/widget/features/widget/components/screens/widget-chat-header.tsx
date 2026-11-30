"use client";

import { Button } from "@workspace/ui";
import { useSetAtom } from "jotai";
import { ArrowLeft } from "lucide-react";
import {
	conversationIdAtom,
	screenAtom,
} from "@/features/widget/atoms/widget-atoms";
import { WidgetHeader } from "@/features/widget/components/widget-header";
import { WidgetStatusBadge } from "@/features/widget/components/widget-status-badge";

export const WidgetChatHeader = () => {
	const setScreen = useSetAtom(screenAtom);
	const setConversationId = useSetAtom(conversationIdAtom);

	const onBack = () => {
		setConversationId(null);
		setScreen("selection");
	};

	return (
		<WidgetHeader className="px-4 py-3  bg-white/90 backdrop-blur-md sticky top-0 z-20">
			<div className="flex items-center justify-between w-full">
				<div className="flex items-center gap-x-2">
					<Button
						onClick={onBack}
						variant="ghost"
						size="icon"
						type="button"
						aria-label="Back to conversations"
						className="h-9 w-9 rounded-full hover:bg-black/5 transition-colors"
					>
						<ArrowLeft className="size-5 text-gray-700" />
					</Button>
					<div className="flex items-center">
						<span className="text-sm font-semibold text-gray-900 mr-2">
							Askly
						</span>
						<WidgetStatusBadge />
					</div>
				</div>
			</div>
		</WidgetHeader>
	);
};
