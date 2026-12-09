"use client";

import { useAtomValue, useSetAtom } from "jotai";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	screenAtom,
	widgetSettingsAtom,
} from "@/features/widget/atoms/widget-atoms";
import { WidgetErrorScreen } from "@/features/widget/components/screens/widget-error-screen";
import { WidgetLoadingScreen } from "@/features/widget/components/screens/widget-loading-screen";
import { WidgetOfflineScreen } from "@/features/widget/components/screens/widget-offline-screen";
import { useAsklyParentMessages } from "@/features/widget/hooks/use-askly-parent-messages";
import { useNetworkStatus } from "@/features/widget/hooks/use-network-status";
import { useProactiveTriggers } from "@/features/widget/hooks/use-proactive-triggers";
import { useVoiceTranscriptMerge } from "@/features/widget/hooks/use-voice-transcript-merge";
import { useWidgetKeyboard } from "@/features/widget/hooks/use-widget-keyboard";
import { postPositionToParent } from "@/features/widget/lib/widget-post-message";
import {
	widgetThemingPosition,
	widgetThemingStyles,
} from "@/features/widget/lib/widget-theming";
import { WidgetSelectionScreen } from "../screens/widget-selection-screen";
import { WidgetTrustScreen } from "../screens/widget-trust-screen";
import { WidgetBranding } from "../widget-branding";
import { WidgetProactivePrompt } from "../widget-proactive-prompt";

const WidgetScreenFallback = () => (
	<div className="flex flex-1 items-center justify-center bg-surface-1">
		<span className="text-sm text-ink-subtle">Loading</span>
	</div>
);

const WidgetChatScreen = dynamic(
	() => import("../screens/widget-chat-screen"),
	{ ssr: false, loading: WidgetScreenFallback },
);

const WidgetVoiceScreen = dynamic(
	() =>
		import("../screens/widget-voice-screen").then(
			(module) => module.WidgetVoiceScreen,
		),
	{ ssr: false, loading: WidgetScreenFallback },
);

const WidgetInboxScreen = dynamic(
	() =>
		import("../screens/widget-inbox-screen").then(
			(module) => module.WidgetInboxScreen,
		),
	{ ssr: false, loading: WidgetScreenFallback },
);

const WidgetContactScreen = dynamic(
	() =>
		import("../screens/widget-contact-screen").then(
			(module) => module.WidgetContactScreen,
		),
	{ ssr: false, loading: WidgetScreenFallback },
);

const WidgetAuthScreen = dynamic(
	() => import("../screens/widget-auth-screen"),
	{ ssr: false, loading: WidgetScreenFallback },
);

interface Props {
	organizationId: string;
}

export const WidgetView = ({ organizationId }: Props) => {
	const screen = useAtomValue(screenAtom);
	const setScreen = useSetAtom(screenAtom);
	const widgetSettings = useAtomValue(widgetSettingsAtom);
	const isOnline = useNetworkStatus();
	const voiceMerge = useVoiceTranscriptMerge();
	const containerRef = useRef<HTMLDivElement>(null);
	const [retryCount, setRetryCount] = useState(0);
	const [hasMounted, setHasMounted] = useState(false);
	useAsklyParentMessages();
	useWidgetKeyboard(containerRef);
	useProactiveTriggers();

	useEffect(() => {
		setHasMounted(true);
	}, []);

	const retry = useCallback(() => {
		setRetryCount((count) => count + 1);
		setScreen("loading");
	}, [setScreen]);

	const theming = widgetSettings?.theming;
	const position = widgetThemingPosition(theming);

	useEffect(() => {
		postPositionToParent(position);
	}, [position]);

	const screenComponents = {
		loading: (
			<WidgetLoadingScreen key={retryCount} organizationId={organizationId} />
		),
		error: <WidgetErrorScreen onRetry={retry} />,
		selection: <WidgetSelectionScreen />,
		voice: <WidgetVoiceScreen {...voiceMerge} />,
		auth: <WidgetAuthScreen />,
		inbox: <WidgetInboxScreen />,
		chat: <WidgetChatScreen />,
		contact: <WidgetContactScreen />,
		trust: <WidgetTrustScreen />,
	};

	const activeScreen = hasMounted
		? screenComponents[screen]
		: screenComponents.loading;
	const showOffline = hasMounted && !isOnline;

	return (
		<div
			ref={containerRef}
			role="dialog"
			aria-modal="true"
			aria-label="Askly support chat"
			tabIndex={-1}
			data-position={position}
			style={widgetThemingStyles(theming)}
			className="flex h-full w-full flex-col overflow-hidden rounded-[2rem] border border-hairline bg-surface-1 font-sans text-foreground antialiased shadow-lg transition-[transform,opacity,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
		>
			<WidgetProactivePrompt />
			{showOffline ? <WidgetOfflineScreen onRetry={retry} /> : activeScreen}
			<WidgetBranding />
		</div>
	);
};
