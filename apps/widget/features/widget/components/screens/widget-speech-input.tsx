"use client";

import { Button, cn } from "@workspace/ui";
import { Mic, MicOff } from "lucide-react";
import { SPEECH_LANGUAGE_OPTIONS, type SpeechLanguage } from "../../lib/speech";

interface Props {
	disabled?: boolean;
	error: string | null;
	interimTranscript: string;
	isListening: boolean;
	isSupported: boolean;
	language: SpeechLanguage;
	onLanguageChange: (language: SpeechLanguage) => void;
	onToggle: () => void;
}

export const WidgetSpeechInput = ({
	disabled,
	error,
	interimTranscript,
	isListening,
	isSupported,
	language,
	onLanguageChange,
	onToggle,
}: Props) => {
	return (
		<div className="flex min-w-0 flex-col gap-1">
			<div className="flex items-center gap-1">
				<label className="sr-only" htmlFor="widget-speech-language">
					Voice input language
				</label>
				<select
					id="widget-speech-language"
					value={language}
					onChange={(event) =>
						onLanguageChange(event.target.value as SpeechLanguage)
					}
					disabled={disabled || isListening || !isSupported}
					className="h-10 max-w-[84px] rounded-lg border border-hairline bg-surface-1 px-2 text-xs text-ink-muted outline-none transition-[border-color,background-color] duration-150 focus:border-hairline-strong disabled:opacity-50"
				>
					{SPEECH_LANGUAGE_OPTIONS.map((option) => (
						<option key={option.value} value={option.value}>
							{option.label}
						</option>
					))}
				</select>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={onToggle}
					disabled={disabled || !isSupported}
					aria-label={isListening ? "Stop voice input" : "Start voice input"}
					aria-pressed={isListening}
					title={
						isSupported
							? isListening
								? "Stop voice input"
								: "Dictate a message"
							: "Voice input isn't supported in this browser"
					}
					className={cn(
						"size-10 rounded-lg transition-[background-color,color,transform] duration-150 active:scale-[0.97]",
						isListening
							? "bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive"
							: "text-ink-subtle hover:bg-surface-2 hover:text-foreground",
					)}
				>
					{isListening ? (
						<MicOff className="size-4" />
					) : (
						<Mic className="size-4" />
					)}
				</Button>
			</div>
			{(interimTranscript || error) && (
				<output
					aria-live="polite"
					className={cn(
						"max-w-[220px] truncate px-1 text-[11px]",
						error ? "text-destructive" : "text-ink-subtle",
					)}
				>
					{error ?? interimTranscript}
				</output>
			)}
		</div>
	);
};
