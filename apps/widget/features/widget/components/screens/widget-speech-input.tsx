"use client";

import { Button } from "@workspace/ui";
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
					className="h-8 max-w-[84px] rounded-lg border border-gray-200 bg-white px-2 text-xs text-gray-600 outline-none transition-colors focus:border-gray-300 disabled:opacity-50"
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
					className={`size-8 rounded-lg ${
						isListening
							? "bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700"
							: "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
					}`}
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
					className={`max-w-[220px] truncate px-1 text-[11px] ${
						error ? "text-red-600" : "text-gray-500"
					}`}
				>
					{error ?? interimTranscript}
				</output>
			)}
		</div>
	);
};
