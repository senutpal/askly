"use client";

import { toUIMessages } from "@convex-dev/agent/react";
import type { Id } from "@workspace/backend/types";
import {
	AIConversation,
	AIConversationContent,
	AIConversationScrollButton,
	AIInput,
	AIInputButton,
	AIInputSubmit,
	AIInputTextarea,
	AIInputToolbar,
	AIInputTools,
	AIMessage,
	AIMessageContent,
	Button,
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	Form,
	FormField,
	GroundedAnswer,
	InfiniteScrollTrigger,
} from "@workspace/ui";
import { MessageSquareIcon, MoreHorizontalIcon, Wand2Icon } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";
import {
	formatMessageTime,
	getAuthorLabel,
	getFirstResponseWait,
} from "../../lib/message-meta";
import { ConversationCsatBadge } from "../conversation-csat-badge";
import { ConversationHandoffPacket } from "../conversation-handoff-packet";
import { ConversationMessage } from "../conversation-message";
import { ConversationHeader } from "./conversation-header";
import { MessageSkeletons } from "./conversation-skeleton";
import { useConversationView } from "./use-conversation-view";

export const ConversationIdView = ({
	conversationId,
}: {
	conversationId: Id<"conversations">;
}) => {
	const {
		conversation,
		messages,
		topElementRef,
		handleLoadMore,
		canLoadMore,
		isLoadingMore,
		form,
		isEnhancing,
		handleEnhanceResponse,
		pendingMessage,
		messageError,
		onSubmit,
		isUpdatingStatus,
		handleToggleStatus,
	} = useConversationView(conversationId);

	const uiMessages = useMemo(
		() => toUIMessages(messages.results ?? []),
		[messages.results],
	);
	const waitMs = getFirstResponseWait(uiMessages);

	const handleCopyTranscript = async () => {
		const transcript = uiMessages
			.filter((message) => message.text.trim().length > 0)
			.map(
				(message) =>
					`[${getAuthorLabel(message)}] ${formatMessageTime(message._creationTime)}\n${message.text}`,
			)
			.join("\n\n");

		try {
			await navigator.clipboard.writeText(transcript);
			toast.success("Transcript copied");
		} catch {
			toast.error("Could not copy transcript");
		}
	};

	if (conversation === null) {
		return (
			<div className="flex h-full items-center justify-center bg-canvas text-sm text-ink-subtle">
				Conversation not found
			</div>
		);
	}

	return (
		<div className="flex h-full flex-col bg-canvas text-foreground">
			<ConversationHeader
				isUpdatingStatus={isUpdatingStatus}
				language={conversation?.contactSession.metadata?.language}
				onCopyTranscript={handleCopyTranscript}
				onToggleStatus={handleToggleStatus}
				status={conversation?.status}
				waitMs={waitMs}
			/>

			<ConversationCsatBadge conversationId={conversationId} />

			<ConversationHandoffPacket
				conversationId={conversationId}
				status={conversation?.status}
			/>

			<AIConversation className="max-h-[calc(100vh-180px)] min-h-[calc(100vh-180px)]">
				<AIConversationContent className="mx-auto w-full max-w-4xl px-4 py-5">
					{messages.status === "LoadingFirstPage" ? (
						<MessageSkeletons />
					) : (
						<>
							<InfiniteScrollTrigger
								canLoadMore={canLoadMore}
								isLoadingMore={isLoadingMore}
								onLoadMore={handleLoadMore}
								ref={topElementRef}
							/>
							{messages.results && messages.results.length === 0 && (
								<Empty className="min-h-64 border-0">
									<EmptyHeader>
										<EmptyMedia variant="icon">
											<MessageSquareIcon />
										</EmptyMedia>
										<EmptyTitle>No messages yet</EmptyTitle>
										<EmptyDescription>
											Messages from the visitor will appear here.
										</EmptyDescription>
									</EmptyHeader>
								</Empty>
							)}
							{uiMessages
								.filter(
									(message) => message.text && message.text.trim().length > 0,
								)
								.map((message) => (
									<ConversationMessage
										conversationId={conversationId}
										key={message.id}
										message={message}
									/>
								))}
							{pendingMessage && (
								<AIMessage className="opacity-60" from="user">
									<AIMessageContent className="shadow-none">
										<GroundedAnswer citations={[]} text={pendingMessage} />
									</AIMessageContent>
								</AIMessage>
							)}
						</>
					)}
				</AIConversationContent>
				<AIConversationScrollButton />
			</AIConversation>

			{messageError && (
				<p className="px-4 pt-2 text-xs text-destructive">{messageError}</p>
			)}

			<div className="shrink-0 border-t border-hairline bg-surface-1 p-3">
				<div className="mx-auto w-full max-w-3xl">
					<Form {...form}>
						<AIInput onSubmit={form.handleSubmit(onSubmit)}>
							<FormField
								control={form.control}
								disabled={conversation?.status === "resolved"}
								name="message"
								render={({ field }) => (
									<AIInputTextarea
										disabled={
											conversation?.status === "resolved" ||
											form.formState.isSubmitting ||
											isEnhancing
										}
										onChange={field.onChange}
										onKeyDown={(e) => {
											if (e.key === "Enter" && !e.shiftKey) {
												e.preventDefault();
												form.handleSubmit(onSubmit)();
											}
										}}
										placeholder={
											conversation?.status === "resolved"
												? "This conversation has been resolved"
												: "Type your response as an operator"
										}
										value={field.value}
									/>
								)}
							/>

							<AIInputToolbar>
								<AIInputTools>
									<AIInputButton
										disabled={
											conversation?.status === "resolved" ||
											isEnhancing ||
											!form.formState.isValid
										}
										onClick={handleEnhanceResponse}
									>
										<Wand2Icon />
										{isEnhancing ? "Enhancing..." : "Enhance"}
									</AIInputButton>
								</AIInputTools>
								<AIInputSubmit
									disabled={
										conversation?.status === "resolved" ||
										!form.formState.isValid ||
										form.formState.isSubmitting ||
										isEnhancing
									}
									status="ready"
									type="submit"
								/>
							</AIInputToolbar>
						</AIInput>
					</Form>
				</div>
			</div>
		</div>
	);
};

export const ConversationIdViewLoading = () => {
	return (
		<div className="flex h-full flex-col bg-canvas text-foreground">
			<header className="flex shrink-0 items-center justify-between border-b border-hairline bg-surface-1 px-3 py-2">
				<Button disabled size="icon-sm" variant="ghost">
					<MoreHorizontalIcon />
				</Button>
			</header>
			<AIConversation className="max-h-[calc(100vh-180px)] min-h-[calc(100vh-180px)]">
				<AIConversationContent className="mx-auto w-full max-w-4xl px-4 py-5">
					<MessageSkeletons />
				</AIConversationContent>
			</AIConversation>
			<div className="shrink-0 border-t border-hairline bg-surface-1 p-3">
				<div className="mx-auto w-full max-w-3xl">
					<AIInput>
						<AIInputTextarea
							disabled
							placeholder="Type Your Response as an operator..."
						/>
						<AIInputToolbar>
							<AIInputTools />
							<AIInputSubmit disabled status="ready" />
						</AIInputToolbar>
					</AIInput>
				</div>
			</div>
		</div>
	);
};
