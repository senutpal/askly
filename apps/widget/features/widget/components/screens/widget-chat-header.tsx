"use client";

import { api } from "@workspace/backend/api";
import {
	isLanguageSupported,
	SUPPORTED_LANGUAGES,
} from "@workspace/shared/config/languages";
import { Avatar, AvatarImage, Button } from "@workspace/ui";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useAtomValue, useSetAtom } from "jotai";
import { ArrowLeft, Globe, Plus, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import {
	contactSessionIdAtomFamily,
	conversationIdAtom,
	errorMessageAtom,
	organizationIdAtom,
	screenAtom,
	trustReturnScreenAtom,
	widgetSettingsAtom,
} from "@/features/widget/atoms/widget-atoms";
import { WidgetHeader } from "@/features/widget/components/widget-header";
import { WidgetStatusBadge } from "@/features/widget/components/widget-status-badge";
import {
	widgetThemingBrandingName,
	widgetThemingLogo,
} from "@/features/widget/lib/widget-theming";

export const WidgetChatHeader = () => {
	const setScreen = useSetAtom(screenAtom);
	const setTrustReturnScreen = useSetAtom(trustReturnScreenAtom);
	const setConversationId = useSetAtom(conversationIdAtom);
	const setErrorMessage = useSetAtom(errorMessageAtom);
	const organizationId = useAtomValue(organizationIdAtom);
	const widgetSettings = useAtomValue(widgetSettingsAtom);
	const contactSessionId = useAtomValue(
		contactSessionIdAtomFamily(organizationId || ""),
	);
	const [language, setLanguage] =
		useState<keyof typeof SUPPORTED_LANGUAGES>("en");
	const [isCreating, setIsCreating] = useState(false);

	const theming = widgetSettings?.theming;
	const logo = widgetThemingLogo(theming);
	const brandingName = widgetThemingBrandingName(theming);
	const createConversation = useMutation(api.public.conversations.create);

	useEffect(() => {
		const [code] = navigator.language.split("-");
		if (code && isLanguageSupported(code)) {
			setLanguage(code);
		}
	}, []);

	const onBack = () => {
		setConversationId(null);
		setScreen("selection");
	};

	const onNewConversation = async () => {
		if (!contactSessionId) {
			setScreen("auth");
			return;
		}
		setIsCreating(true);
		try {
			const conversationId = await createConversation({ contactSessionId });
			setConversationId(conversationId);
		} catch (error) {
			const data =
				error instanceof ConvexError
					? (error.data as { message?: string } | undefined)
					: undefined;
			setErrorMessage(
				data?.message ||
					"We couldn't start a new conversation. Please try again.",
			);
			setScreen("error");
		} finally {
			setIsCreating(false);
		}
	};

	return (
		<WidgetHeader className="sticky top-0 z-20 px-4 py-3">
			<div className="flex items-center justify-between w-full">
				<div className="flex items-center gap-x-2">
					<Button
						onClick={onBack}
						variant="ghost"
						size="icon"
						type="button"
						aria-label="Back to conversations"
						className="size-10 rounded-full text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-2 hover:text-foreground"
					>
						<ArrowLeft className="size-5" />
					</Button>
					<div className="flex items-center gap-2">
						{logo && (
							<Avatar className="h-6 w-6 rounded-md">
								<AvatarImage src={logo} alt="" />
							</Avatar>
						)}
						<span className="text-sm font-semibold text-foreground">
							{brandingName}
						</span>
						<WidgetStatusBadge />
						<span
							title={`Language: ${SUPPORTED_LANGUAGES[language].name}`}
							className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-medium text-ink-muted"
						>
							<Globe className="size-3" />
							{SUPPORTED_LANGUAGES[language].nativeName}
						</span>
					</div>
				</div>
				<div className="flex items-center pr-8">
					<Button
						type="button"
						variant="ghost"
						size="icon"
						aria-label="How Askly answers"
						onClick={() => {
							setTrustReturnScreen("chat");
							setScreen("trust");
						}}
						className="size-10 rounded-full text-ink-subtle transition-[background-color,color] duration-150 hover:bg-surface-2 hover:text-foreground"
					>
						<ShieldCheck className="size-5" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						aria-label="Start a new conversation"
						onClick={() => void onNewConversation()}
						disabled={isCreating}
						className="size-10 rounded-full text-ink-subtle transition-[background-color,color] duration-150 hover:bg-surface-2 hover:text-foreground"
					>
						<Plus className="size-5" />
					</Button>
				</div>
			</div>
		</WidgetHeader>
	);
};
