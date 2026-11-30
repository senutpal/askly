"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@workspace/backend/api";
import type { Id } from "@workspace/backend/types";
import { useInfiniteScroll } from "@workspace/ui";
import { useAction, useMutation } from "convex/react";
import { useQuery } from "convex-helpers/react/cache/hooks";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useCachedThreadMessages } from "@/hooks/use-cached-thread-messages";

const formSchema = z.object({
	message: z.string().min(1, "Message is required"),
});

export function useConversationView(conversationId: Id<"conversations">) {
	const conversation = useQuery(api.private.conversations.getOne, {
		conversationId,
	});

	const messagesArgs = conversation?.threadId
		? { threadId: conversation.threadId }
		: "skip";

	const messages = useCachedThreadMessages(
		api.private.messages.getMany,
		messagesArgs,
		{ initialNumItems: 10 },
	);
	const { topElementRef, handleLoadMore, canLoadMore, isLoadingMore } =
		useInfiniteScroll({
			status: messages.status,
			loadMore: messages.loadMore,
			loadSize: 10,
		});

	const form = useForm<z.infer<typeof formSchema>>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			message: "",
		},
		mode: "onChange",
	});
	const [isEnhancing, setIsEnhancing] = useState(false);
	const enhanceResponse = useAction(api.private.messages.enhanceResponse);
	const handleEnhanceResponse = async () => {
		setIsEnhancing(true);
		const currentValue = form.getValues("message");
		try {
			const response = await enhanceResponse({
				prompt: currentValue,
			});

			form.setValue("message", response);
		} catch (error) {
			console.error(error);
		} finally {
			setIsEnhancing(false);
		}
	};

	const createMessage = useMutation(api.private.messages.create);
	const [pendingMessage, setPendingMessage] = useState<string | null>(null);
	const [messageError, setMessageError] = useState<string | null>(null);

	const onSubmit = async (values: z.infer<typeof formSchema>) => {
		setPendingMessage(values.message);
		setMessageError(null);
		try {
			await createMessage({
				conversationId,
				prompt: values.message,
			});
			form.reset();
			setPendingMessage(null);
		} catch (error) {
			console.error(error);
			setPendingMessage(null);
			setMessageError("Message could not be sent. Please try again.");
		}
	};

	const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

	const updateConversationStatus = useMutation(
		api.private.conversations.updateStatus,
	);

	const handleToggleStatus = async () => {
		if (!conversation) {
			return;
		}

		setIsUpdatingStatus(true);

		let newStatus: "unresolved" | "resolved" | "escalated";
		if (conversation.status === "unresolved") {
			newStatus = "escalated";
		} else if (conversation.status === "escalated") {
			newStatus = "resolved";
		} else {
			newStatus = "unresolved";
		}

		try {
			await updateConversationStatus({
				conversationId,
				status: newStatus,
			});
		} catch (error) {
			console.error(error);
		} finally {
			setIsUpdatingStatus(false);
		}
	};

	return {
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
	};
}
