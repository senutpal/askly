import { toUIMessages, useThreadMessages } from "@convex-dev/agent/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@workspace/backend/api";
import {
	AIConversation,
	AIConversationContent,
	AISuggestion,
	AISuggestions,
	getAnswerCitations,
	getAnswerConsistency,
	InfiniteScrollTrigger,
	useInfiniteScroll,
} from "@workspace/ui";
import { useAction, useQuery } from "convex/react";
import { useAtomValue, useSetAtom } from "jotai";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
	contactSessionIdAtomFamily,
	conversationIdAtom,
	errorMessageAtom,
	organizationIdAtom,
	widgetSettingsAtom,
} from "@/features/widget";
import {
	type AnswerRating,
	type HandoffRating,
	useWidgetCsat,
} from "@/features/widget/hooks/use-widget-csat";
import { useWidgetPedagogy } from "@/features/widget/hooks/use-widget-pedagogy";
import type { SpeechAnswerLanguage } from "@/features/widget/lib/speech";
import {
	type ChatFormValues,
	chatFormSchema,
	type FailedSend,
	WidgetChatComposer,
} from "./widget-chat-composer";
import { WidgetChatHeader } from "./widget-chat-header";
import { WidgetChatMessage } from "./widget-chat-message";
import {
	getErrorMessage,
	humanAgentName,
	newIdempotencyKey,
} from "./widget-chat-utils";
import { WidgetCsatHandoff } from "./widget-csat-handoff";
import { WidgetHandoffStatus } from "./widget-handoff-status";
export default function WidgetChatScreen() {
	const setErrorMessage = useSetAtom(errorMessageAtom);
	const [sendError, setSendError] = useState<string | null>(null);
	const [failedSend, setFailedSend] = useState<FailedSend | null>(null);
	const [isSending, setIsSending] = useState(false);
	const [optimistic, setOptimistic] = useState<{ id: string; text: string }[]>(
		[],
	);
	const widgetSettings = useAtomValue(widgetSettingsAtom);
	const conversationId = useAtomValue(conversationIdAtom);
	const organizationId = useAtomValue(organizationIdAtom);
	const contactSessionId = useAtomValue(
		contactSessionIdAtomFamily(organizationId || ""),
	);
	const { ratings, onRateAnswer, onRateHandoff } = useWidgetCsat(
		contactSessionId,
		conversationId,
	);
	const suggestions = useMemo(() => {
		if (!widgetSettings) {
			return;
		}
		return Object.keys(widgetSettings.defaultSuggestions).map((key) => {
			return widgetSettings.defaultSuggestions[
				key as keyof typeof widgetSettings.defaultSuggestions
			];
		});
	}, [widgetSettings]);
	const conversation = useQuery(
		api.public.conversations.getOne,
		conversationId && contactSessionId
			? { conversationId, contactSessionId }
			: "skip",
	);
	const messages = useThreadMessages(
		api.public.messages.getMany,
		conversation?.threadId && contactSessionId
			? {
					threadId: conversation.threadId,
					contactSessionId,
				}
			: "skip",
		{ initialNumItems: 20 },
	);
	const { topElementRef, handleLoadMore, canLoadMore, isLoadingMore } =
		useInfiniteScroll({
			status: messages.status,
			loadMore: messages.loadMore,
			loadSize: 10,
		});
	const form = useForm<ChatFormValues>({
		resolver: zodResolver(chatFormSchema),
		defaultValues: {
			message: "",
		},
		mode: "onChange",
	});

	const createMessage = useAction(api.public.messages.create);
	const sendMessage = async (
		text: string,
		idempotencyKey = newIdempotencyKey(),
		language?: SpeechAnswerLanguage,
	) => {
		if (!conversation || !contactSessionId || isSending) {
			return;
		}
		setSendError(null);
		setFailedSend(null);
		setIsSending(true);
		setOptimistic((current) => [...current, { id: idempotencyKey, text }]);
		try {
			await createMessage({
				threadId: conversation.threadId,
				prompt: text,
				contactSessionId,
				idempotencyKey,
				...(language ? { language } : {}),
			});
			form.reset();
		} catch (error) {
			const message = getErrorMessage(
				error,
				"Your message couldn't be sent. Please try again.",
			);
			setSendError(message);
			setFailedSend({ text, idempotencyKey, language });
			setErrorMessage(message);
		} finally {
			setIsSending(false);
			setOptimistic((current) =>
				current.filter((item) => item.id !== idempotencyKey),
			);
		}
	};

	const onSubmit = (values: ChatFormValues, language?: SpeechAnswerLanguage) =>
		sendMessage(values.message, undefined, language);
	const handleRateAnswer = (answerId: string, value: AnswerRating) => {
		void onRateAnswer(answerId, value).catch(() => {
			setSendError("Your feedback couldn't be saved. Please try again.");
		});
	};
	const handleRateHandoff = (value: HandoffRating) => {
		void onRateHandoff(value).catch(() => {
			setSendError("Your feedback couldn't be saved. Please try again.");
		});
	};
	const onRetry = () => {
		if (failedSend) {
			void sendMessage(
				failedSend.text,
				failedSend.idempotencyKey,
				failedSend.language,
			);
		}
	};
	const uiMessages = useMemo(
		() => toUIMessages(messages.results ?? []),
		[messages.results],
	);
	const { rerunAnswer, isRerunning } = useWidgetPedagogy({
		contactSessionId,
		messages: uiMessages,
		onError: setSendError,
		threadId: conversation?.threadId,
	});
	const lastMessage = uiMessages.at(-1);
	const isLastMessageLoading =
		lastMessage?.role === "assistant" &&
		!lastMessage.text.trim() &&
		(lastMessage.status === "streaming" || lastMessage.status === "pending");
	const showSuggestions =
		conversation?.status === "unresolved" &&
		!isSending &&
		!isLastMessageLoading &&
		lastMessage?.role === "assistant";
	return (
		<div className="flex h-full flex-col bg-surface-1">
			<WidgetChatHeader />
			<WidgetHandoffStatus
				availability={conversation?.operatorAvailability}
				humanControlled={conversation?.humanControlled}
			/>
			<AIConversation className="bg-surface-1">
				<AIConversationContent className="px-4 py-4 gap-y-6">
					<InfiniteScrollTrigger
						canLoadMore={canLoadMore}
						isLoadingMore={isLoadingMore}
						onLoadMore={handleLoadMore}
						ref={topElementRef}
					/>
					{optimistic
						.filter(
							(item) =>
								!uiMessages.some(
									(real) => real.role === "user" && real.text === item.text,
								),
						)
						.map((item) => (
							<WidgetChatMessage
								from="user"
								isSending
								key={item.id}
								text={item.text}
							/>
						))}
					{uiMessages.map((message, index) => {
						const hasText = !!(message.text && message.text.trim().length > 0);
						const isLoading =
							message.role === "assistant" &&
							!hasText &&
							(message.status === "streaming" || message.status === "pending");
						if (!hasText && !isLoading) {
							return null;
						}

						return (
							<WidgetChatMessage
								answerId={message.role === "assistant" ? message.id : undefined}
								author={humanAgentName(message)}
								citations={getAnswerCitations(message.parts)}
								consistency={getAnswerConsistency(message.parts)}
								from={message.role === "user" ? "user" : "assistant"}
								isLoading={isLoading}
								key={message.id}
								onPedagogy={
									message.role === "assistant" &&
									conversation?.status === "unresolved" &&
									uiMessages
										.slice(0, index)
										.some(
											(item) =>
												item.role === "user" && item.text.trim().length > 0,
										)
										? (mode) => void rerunAnswer(message.id, mode)
										: undefined
								}
								onRate={
									message.role === "assistant"
										? (value) => handleRateAnswer(message.id, value)
										: undefined
								}
								pedagogyDisabled={isRerunning || isSending}
								rating={
									ratings?.answers.find((item) => item.answerId === message.id)
										?.value
								}
								text={message.text}
							/>
						);
					})}
				</AIConversationContent>
			</AIConversation>
			{conversation?.status === "resolved" && conversation.handoffAt && (
				<WidgetCsatHandoff
					onRate={handleRateHandoff}
					value={ratings?.handoff ?? null}
				/>
			)}
			{showSuggestions && (
				<AISuggestions className="flex w-full flex-col items-end p-4 gap-2">
					{suggestions?.map((suggestion) => {
						if (!suggestion) {
							return null;
						}

						return (
							<AISuggestion
								key={suggestion}
								onClick={(text) => {
									void sendMessage(text);
								}}
								disabled={isSending}
								suggestion={suggestion}
								className="rounded-xl border border-hairline bg-surface-1 px-4 py-2 text-sm text-foreground shadow-sm transition-[background-color,border-color,color] duration-150 hover:border-hairline-strong hover:bg-surface-2"
							/>
						);
					})}
				</AISuggestions>
			)}
			<WidgetChatComposer
				form={form}
				failedSend={failedSend}
				isEscalated={conversation?.status === "escalated"}
				isResolved={conversation?.status === "resolved"}
				isSending={isSending}
				onRetry={onRetry}
				onSubmit={onSubmit}
				sendError={sendError}
			/>
		</div>
	);
}
