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
import { useAtom } from "jotai";
import { RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { z } from "zod";
import { speechLanguageAtom } from "../../atoms/widget-atoms";
import { useSpeechToText } from "../../hooks/use-speech-to-text";
import {
	type SpeechAnswerLanguage,
	speechAnswerLanguage,
	speechLocale,
} from "../../lib/speech";
import { WidgetSpeechInput } from "./widget-speech-input";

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
	language?: SpeechAnswerLanguage;
}

interface Props {
	form: UseFormReturn<ChatFormValues>;
	onSubmit: (
		values: ChatFormValues,
		language?: SpeechAnswerLanguage,
	) => Promise<void>;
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
	const [speechLanguage, setSpeechLanguage] = useAtom(speechLanguageAtom);
	const dictationLanguageRef = useRef<SpeechAnswerLanguage | undefined>(
		undefined,
	);
	const speechLanguageRef = useRef(speechLanguage);
	speechLanguageRef.current = speechLanguage;
	const suppressTranscriptRef = useRef(false);
	const browserLanguage =
		typeof navigator === "undefined" ? "en-IN" : navigator.language;
	const {
		isSupported,
		isListening,
		interimTranscript,
		error: speechError,
		stop,
		commitInterim,
		toggle,
	} = useSpeechToText({
		language: speechLocale(speechLanguage, browserLanguage),
		onTranscript: (text) => {
			if (suppressTranscriptRef.current) {
				return;
			}
			const current = form.getValues("message").trim();
			const next = current ? `${current} ${text}` : text;
			form.setValue("message", next.slice(0, MAX_MESSAGE_LENGTH), {
				shouldDirty: true,
				shouldValidate: true,
			});
			dictationLanguageRef.current = speechAnswerLanguage(
				speechLanguageRef.current,
			);
		},
	});

	const handleToggleSpeech = () => {
		if (!isListening) {
			suppressTranscriptRef.current = false;
		}
		toggle();
	};

	useEffect(() => {
		if (!isSending) {
			return;
		}
		commitInterim();
		suppressTranscriptRef.current = true;
		stop();
	}, [commitInterim, isSending, stop]);

	const submitValues = async (values: ChatFormValues) => {
		suppressTranscriptRef.current = true;
		stop();
		const language = dictationLanguageRef.current;
		dictationLanguageRef.current = undefined;
		await onSubmit(values, language);
	};

	const submitWithInterim = () => {
		commitInterim();
		void form.handleSubmit(submitValues)();
	};

	return (
		<div className="border-t border-hairline bg-surface-1/80 p-4 backdrop-blur-md">
			{sendError && (
				<div
					role="alert"
					aria-live="polite"
					className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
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
							className="shrink-0 gap-1 rounded-lg px-2 text-destructive transition-[background-color,color] duration-150 hover:bg-destructive/10 hover:text-destructive"
						>
							<RotateCcw className="size-3.5" />
							Retry
						</Button>
					)}
				</div>
			)}
			<Form {...form}>
				<AIInput
					className="overflow-hidden rounded-2xl border border-hairline bg-surface-1 shadow-sm transition-[border-color,box-shadow] duration-150 focus-within:border-hairline-strong focus-within:ring-2 focus-within:ring-ring/30"
					onSubmit={(event) => {
						event.preventDefault();
						submitWithInterim();
					}}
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
								onChange={(event) => {
									dictationLanguageRef.current = undefined;
									field.onChange(event);
								}}
								onKeyDown={(event) => {
									if (event.key === "Enter" && !event.shiftKey) {
										event.preventDefault();
										submitWithInterim();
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
								className="min-h-[44px] px-4 py-3 text-[15px] placeholder:text-ink-tertiary"
							/>
						)}
					/>
					<AIInputToolbar className="pr-2 pb-2">
						<AIInputTools
							role="group"
							aria-label="Message tools"
							className="text-ink-subtle transition-colors duration-150 hover:text-ink-muted"
						>
							<WidgetSpeechInput
								disabled={isResolved || isSending}
								error={speechError}
								interimTranscript={interimTranscript}
								isListening={isListening}
								isSupported={isSupported}
								language={speechLanguage}
								onLanguageChange={setSpeechLanguage}
								onToggle={handleToggleSpeech}
							/>
						</AIInputTools>
						<AIInputSubmit
							disabled={
								isResolved ||
								isSending ||
								(!form.formState.isValid &&
									interimTranscript.trim().length === 0)
							}
							status={isSending ? "submitted" : "ready"}
							type="submit"
							aria-label="Send message"
							className="flex size-10 items-center justify-center rounded-xl bg-primary p-0 text-primary-foreground transition-[background-color,transform] duration-150 hover:bg-primary-hover active:scale-[0.97]"
						/>
					</AIInputToolbar>
					<label className="sr-only" htmlFor="widget-message">
						Message
					</label>
				</AIInput>
				<div className="mt-2 flex items-center justify-between gap-3 px-1 text-[11px] text-ink-subtle">
					<span role="note">
						{isEscalated
							? "You're chatting with the support team."
							: "Askly can make mistakes. Verify important information."}
					</span>
					<span
						className={cn(
							"shrink-0 tabular-nums",
							length >= MAX_MESSAGE_LENGTH && "text-warning",
						)}
					>
						{length}/{MAX_MESSAGE_LENGTH}
					</span>
				</div>
			</Form>
		</div>
	);
};
