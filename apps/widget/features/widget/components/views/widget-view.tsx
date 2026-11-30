"use client";

import { useAtomValue } from "jotai";
import { useRef } from "react";
import { screenAtom } from "@/features/widget/atoms/widget-atoms";
import WidgetAuthScreen from "@/features/widget/components/screens/widget-auth-screen";
import { WidgetErrorScreen } from "@/features/widget/components/screens/widget-error-screen";
import { WidgetLoadingScreen } from "@/features/widget/components/screens/widget-loading-screen";
import { useAsklyParentMessages } from "@/features/widget/hooks/use-askly-parent-messages";
import { useWidgetKeyboard } from "@/features/widget/hooks/use-widget-keyboard";
import WidgetChatScreen from "../screens/widget-chat-screen";
import { WidgetContactScreen } from "../screens/widget-contact-screen";
import { WidgetInboxScreen } from "../screens/widget-inbox-screen";
import { WidgetSelectionScreen } from "../screens/widget-selection-screen";
import { WidgetVoiceScreen } from "../screens/widget-voice-screen";

interface Props {
	organizationId: string;
}

export const WidgetView = ({ organizationId }: Props) => {
	const screen = useAtomValue(screenAtom);
	const containerRef = useRef<HTMLElement>(null);
	useAsklyParentMessages();
	useWidgetKeyboard(containerRef);

	const screenComponents = {
		loading: <WidgetLoadingScreen organizationId={organizationId} />,
		error: <WidgetErrorScreen />,
		selection: <WidgetSelectionScreen />,
		voice: <WidgetVoiceScreen />,
		auth: <WidgetAuthScreen />,
		inbox: <WidgetInboxScreen />,
		chat: <WidgetChatScreen />,
		contact: <WidgetContactScreen />,
	};

	return (
		<main
			ref={containerRef}
			role="dialog"
			aria-modal="true"
			aria-label="Askly support chat"
			tabIndex={-1}
			className="flex h-full w-full flex-col overflow-hidden rounded-[2rem] border border-black/5 bg-white shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] font-sans antialiased"
		>
			{screenComponents[screen]}
		</main>
	);
};
