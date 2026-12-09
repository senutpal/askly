import {
	AIConversation,
	AIConversationContent,
	AIConversationScrollButton,
	AIMessage,
	AIMessageContent,
	Button,
} from "@workspace/ui";
import { useSetAtom } from "jotai";
import { ArrowLeftIcon, Mic, MicOff, RotateCcw } from "lucide-react";
import { screenAtom } from "../../atoms/widget-atoms";
import { useVapi } from "../../hooks/use-vapi";
import type { VoiceTranscriptMergeState } from "../../hooks/use-voice-transcript-merge";
import { WidgetHeader } from "../widget-header";

export const WidgetVoiceScreen = ({
	pendingMerge,
	isMerging,
	mergeError,
	handleCallStarted,
	handleCallEnded,
	retryMerge,
	discardMerge,
	clearMergeError,
}: VoiceTranscriptMergeState) => {
	const setScreen = useSetAtom(screenAtom);
	const {
		isConnected,
		isSpeaking,
		transcript,
		endCall,
		isConnecting,
		startCall,
		error,
	} = useVapi({
		onCallEnded: handleCallEnded,
		onCallStarted: handleCallStarted,
	});

	const handleStartCall = () => {
		clearMergeError();
		startCall();
	};

	return (
		<div className="flex h-full flex-col bg-surface-1">
			<WidgetHeader className="px-4 py-4">
				<div className="flex items-center gap-x-3">
					<Button
						onClick={() => setScreen("selection")}
						variant="ghost"
						size="icon"
						type="button"
						aria-label="Back to options"
						disabled={isMerging || isConnected || pendingMerge !== null}
						className="size-10 rounded-full text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-2 hover:text-foreground"
					>
						<ArrowLeftIcon className="size-4" />
					</Button>
					<span className="text-base font-semibold text-foreground">
						Voice call
					</span>
				</div>
			</WidgetHeader>
			{transcript.length > 0 ? (
				<AIConversation className="h-full bg-surface-1">
					<AIConversationContent className="gap-y-4 px-4 py-4">
						{transcript.map((message, index) => (
							<AIMessage
								from={message.role}
								key={`${message.role}-${index}-${message.text}`}
								className="gap-3"
							>
								<AIMessageContent
									className={
										message.role === "user"
											? "rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-[15px] leading-relaxed text-primary-foreground shadow-sm"
											: "rounded-2xl rounded-tl-sm border border-hairline bg-surface-2 px-4 py-2.5 text-[15px] leading-relaxed text-foreground"
									}
								>
									{message.text}
								</AIMessageContent>
							</AIMessage>
						))}
					</AIConversationContent>
					<AIConversationScrollButton />
				</AIConversation>
			) : (
				<div className="flex h-full flex-1 flex-col items-center justify-center gap-y-8 p-6">
					<div className="relative flex size-32 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
						{isConnected && (
							<span
								aria-hidden="true"
								className={`absolute inset-2 rounded-full bg-primary/10 ${
									isSpeaking ? "motion-safe:animate-pulse" : ""
								}`}
							/>
						)}
						<Mic
							className="relative z-10 size-12 text-primary"
							strokeWidth={1.5}
						/>
					</div>
					<div className="space-y-1 text-center">
						<p className="text-lg font-semibold text-foreground">
							{isConnected
								? isSpeaking
									? "Assistant is speaking"
									: "Listening"
								: "Start a voice call"}
						</p>
						<p className="text-sm text-ink-subtle">
							{isConnected
								? "Speak naturally to interact"
								: "Talk to our assistant in real time"}
						</p>
						{!isConnected && (
							<p className="text-xs text-ink-tertiary">
								Your spoken turns are added to chat after the call. Assistant
								replies stay in the call.
							</p>
						)}
					</div>
				</div>
			)}
			{mergeError && (
				<div
					role="alert"
					aria-live="polite"
					className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive"
				>
					<span>{mergeError}</span>
					{pendingMerge && (
						<>
							<Button
								type="button"
								size="sm"
								variant="ghost"
								onClick={retryMerge}
								disabled={isMerging}
								className="shrink-0 gap-1 rounded-lg px-2 text-destructive transition-[background-color,color] duration-150 hover:bg-destructive/10 hover:text-destructive"
							>
								<RotateCcw className="size-3.5" />
								Retry
							</Button>
							<Button
								type="button"
								size="sm"
								variant="ghost"
								onClick={discardMerge}
								disabled={isMerging}
								className="shrink-0 rounded-lg px-2 text-destructive transition-[background-color,color] duration-150 hover:bg-destructive/10 hover:text-destructive"
							>
								Discard
							</Button>
						</>
					)}
				</div>
			)}
			{error && (
				<p
					role="alert"
					aria-live="polite"
					className="mx-4 mb-2 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive"
				>
					{error.message ||
						"The voice call couldn't be connected. Please try again."}
				</p>
			)}
			<div className="border-t border-hairline bg-surface-1 p-6 pb-8">
				<div className="flex flex-col items-center gap-y-4">
					<div className="flex w-full justify-center">
						{isConnected ? (
							<Button
								variant="destructive"
								className="h-12 w-full rounded-2xl text-sm font-medium shadow-sm transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98]"
								size="lg"
								type="button"
								aria-label="End voice call"
								onClick={() => endCall()}
							>
								<MicOff className="mr-2 size-4" />
								End call
							</Button>
						) : (
							<Button
								disabled={isConnecting || isMerging || pendingMerge !== null}
								size="lg"
								type="button"
								aria-label="Start voice call"
								onClick={handleStartCall}
								className="h-12 w-full rounded-2xl text-sm font-medium shadow-sm transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.98]"
							>
								{isMerging ? (
									"Saving conversation"
								) : isConnecting ? (
									"Connecting"
								) : (
									<>
										<Mic className="mr-2 size-4" />
										Start call
									</>
								)}
							</Button>
						)}
					</div>
				</div>
			</div>
		</div>
	);
};
