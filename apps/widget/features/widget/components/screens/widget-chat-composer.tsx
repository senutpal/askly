"use client";

import {
	AIInput,
	AIInputSubmit,
	AIInputTextarea,
	AIInputToolbar,
	AIInputTools,
	Button,
	cn,
	Form,
	FormField,
} from "@workspace/ui";
import { RotateCcw } from "lucide-react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { z } from "zod";

const MAX_MESSAGE_LENGTH = 4000;

export const chatFormSchema = z.object({
	message: z
		.string()
		.min(1, "Message is required")
		.max(MAX_MESSAGE_LENGTH, "Message is too long"),
});

export type ChatFormValues = z.infer<typeof chatFormSchema>;

export interface FailedSend {
	text: string;
	idempotencyKey: string;
}

interface Props {
	form: UseFormReturn<ChatFormValues>;
	onSubmit: (values: ChatFormValues) => Promise<void>;
	onRetry: () => void;
	sendError: string | null;
	failedSend: FailedSend | null;
	isSending: boolean;
	isEscalated: boolean;
	isResolved: boolean;
}

export const WidgetChatComposer = ({
	form,
	onSubmit,
	onRetry,
	sendError,
	failedSend,
	isSending,
	isEscalated,
	isResolved,
}: Props) => {
	const message = useWatch({ control: form.control, name: "message" });
	const length = message?.length ?? 0;

	return (
		<div className="p-4 bg-white/80 backdrop-blur-md border-t border-gray-100">
			{sendError && (
				<div
					role="alert"
					aria-live="polite"
					className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600"
				>
					<span>{sendError}</span>
					{failedSend && (
						<Button
							type="button"
							size="sm"
							variant="ghost"
							onClick={onRetry}
							disabled={isSending}
							aria-label="Retry sending message"
							className="shrink-0 gap-1 rounded-lg px-2 text-red-600 hover:bg-red-100 hover:text-red-700"
						>
							<RotateCcw className="size-3.5" />
							Retry
						</Button>
					)}
				</div>
			)}
			<Form {...form}>
				<AIInput
					className="rounded-2xl border border-gray-200 bg-white shadow-lg shadow-black/5 focus-within:border-black/10 focus-within:ring-4 focus-within:ring-black/[0.03] transition-all overflow-hidden"
					onSubmit={form.handleSubmit(onSubmit)}
				>
					<FormField
						control={form.control}
						disabled={isResolved}
						name="message"
						render={({ field }) => (
							<AIInputTextarea
								data-askly-composer
								id="widget-message"
								disabled={isResolved}
								maxLength={MAX_MESSAGE_LENGTH}
								onChange={field.onChange}
								onKeyDown={(event) => {
									if (event.key === "Enter" && !event.shiftKey) {
										event.preventDefault();
										void form.handleSubmit(onSubmit)();
									}
								}}
								placeholder={
									isResolved
										? "This conversation has been resolved"
										: isEscalated
											? "Message the support team..."
											: "Type a message..."
								}
								value={field.value}
								className="min-h-[44px] py-3 px-4 text-[15px] placeholder:text-gray-400"
							/>
						)}
					/>
					<AIInputToolbar className="pr-2 pb-2">
						<AIInputTools
							role="group"
							aria-label="Message attachments"
							className="text-gray-400 hover:text-gray-600"
						/>
						<AIInputSubmit
							disabled={isResolved || isSending || !form.formState.isValid}
							status={isSending ? "submitted" : "ready"}
							type="submit"
							aria-label="Send message"
							className="bg-black text-white hover:bg-gray-800 rounded-xl h-8 w-8 p-0 flex items-center justify-center transition-colors"
						/>
					</AIInputToolbar>
					<label className="sr-only" htmlFor="widget-message">
						Message
					</label>
				</AIInput>
				<div className="mt-2 flex items-center justify-between gap-3 px-1 text-[11px] text-gray-400">
					<span role="note">
						{isEscalated
							? "You're chatting with the support team."
							: "Askly can make mistakes. Verify important information."}
					</span>
					<span
						className={cn(
							"shrink-0 tabular-nums",
							length >= MAX_MESSAGE_LENGTH && "text-amber-600",
						)}
					>
						{length}/{MAX_MESSAGE_LENGTH}
					</span>
				</div>
			</Form>
		</div>
	);
};
