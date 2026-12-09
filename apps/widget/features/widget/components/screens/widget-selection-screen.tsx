"use client";

import { api } from "@workspace/backend/api";
import { Button } from "@workspace/ui";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useAtomValue, useSetAtom } from "jotai";
import { ChevronRightIcon, MessageSquareText, Mic, Phone } from "lucide-react";
import { useState } from "react";
import {
	contactSessionIdAtomFamily,
	conversationIdAtom,
	errorMessageAtom,
	hasVapiSecretsAtom,
	organizationIdAtom,
	screenAtom,
	widgetSettingsAtom,
} from "../../atoms/widget-atoms";
import { WidgetFooter } from "../widget-footer";
import { WidgetHeader } from "../widget-header";
import { WidgetPrivacyControls } from "../widget-privacy-controls";

const optionClassName =
	"group flex h-auto w-full items-start gap-3 rounded-3xl border border-hairline bg-surface-1 p-5 text-left shadow-sm transition-[transform,opacity,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-hairline-strong hover:bg-surface-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas";

const optionIconClassName =
	"flex h-10 w-10 items-center justify-center rounded-2xl bg-surface-2 text-ink-muted transition-[background-color,border-color] duration-200 group-hover:bg-surface-3 group-hover:text-foreground";

export const WidgetSelectionScreen = () => {
	const setScreen = useSetAtom(screenAtom);
	const setErrorMessage = useSetAtom(errorMessageAtom);
	const setConversationId = useSetAtom(conversationIdAtom);

	const organizationId = useAtomValue(organizationIdAtom);
	const widgetSettings = useAtomValue(widgetSettingsAtom);
	const hasVapiSecrets = useAtomValue(hasVapiSecretsAtom);
	const contactSessionId = useAtomValue(
		contactSessionIdAtomFamily(organizationId || ""),
	);

	const createConversation = useMutation(api.public.conversations.create);
	const [isPending, setIsPending] = useState(false);

	const handleNewConversation = async () => {
		if (!organizationId) {
			setScreen("error");
			setErrorMessage("Missing organization ID");
			return;
		}
		if (!contactSessionId) {
			setScreen("auth");
			return;
		}
		setIsPending(true);
		try {
			const conversationId = await createConversation({
				contactSessionId,
			});
			setConversationId(conversationId);
			setScreen("chat");
		} catch (error) {
			const data =
				error instanceof ConvexError
					? (error.data as { code?: string; message?: string } | undefined)
					: undefined;

			if (data?.code === "UNAUTHORIZED") {
				setErrorMessage(
					data.message || "Your session has expired. Please try again.",
				);
				setScreen("auth");
				return;
			}

			setErrorMessage(
				data?.message ||
					"We couldn't start your conversation. Please try again.",
			);
			setScreen("error");
		} finally {
			setIsPending(false);
		}
	};

	return (
		<>
			<WidgetHeader title="Hi there" subtitle="Let's get you started" />
			<div className="flex flex-1 flex-col gap-5 overflow-y-auto bg-canvas px-6 pt-5">
				<Button
					onClick={handleNewConversation}
					disabled={isPending}
					className={optionClassName}
					variant="ghost"
				>
					<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
						<MessageSquareText className="size-5" strokeWidth={2.5} />
					</div>
					<div className="flex w-full items-center justify-between">
						<div className="flex flex-col items-start gap-0.5">
							<span className="text-base font-semibold text-foreground">
								Start chat
							</span>
							<span className="text-xs font-medium text-ink-subtle">
								Chat with our AI assistant
							</span>
						</div>
						<ChevronRightIcon className="size-5 text-ink-tertiary transition-[transform,opacity,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1 group-hover:text-ink-muted" />
					</div>
				</Button>

				{hasVapiSecrets && widgetSettings?.vapiSettings?.assistantId && (
					<Button
						onClick={() => {
							setScreen("voice");
						}}
						disabled={isPending}
						className={optionClassName}
						variant="ghost"
					>
						<div className={optionIconClassName}>
							<Mic className="size-5" strokeWidth={2.5} />
						</div>
						<div className="flex w-full items-center justify-between">
							<div className="flex flex-col items-start gap-0.5">
								<span className="text-base font-semibold text-foreground">
									Voice call
								</span>
								<span className="text-xs font-medium text-ink-subtle">
									Talk to us directly
								</span>
							</div>
							<ChevronRightIcon className="size-5 text-ink-tertiary transition-[transform,opacity,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1 group-hover:text-ink-muted" />
						</div>
					</Button>
				)}
				{hasVapiSecrets && widgetSettings?.vapiSettings?.phoneNumber && (
					<Button
						onClick={() => {
							setScreen("contact");
						}}
						disabled={isPending}
						className={optionClassName}
						variant="ghost"
					>
						<div className={optionIconClassName}>
							<Phone className="size-5" strokeWidth={2.5} />
						</div>
						<div className="flex w-full items-center justify-between">
							<div className="flex flex-col items-start gap-0.5">
								<span className="text-base font-semibold text-foreground">
									Call us
								</span>
								<span className="text-xs font-medium text-ink-subtle">
									Reach our support team
								</span>
							</div>
							<ChevronRightIcon className="size-5 text-ink-tertiary transition-[transform,opacity,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1 group-hover:text-ink-muted" />
						</div>
					</Button>
				)}
			</div>

			{contactSessionId && (
				<WidgetPrivacyControls contactSessionId={contactSessionId} />
			)}
			<WidgetFooter />
		</>
	);
};
