import {
	getLanguageCodes,
	SUPPORTED_LANGUAGES,
} from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";

export type SpeechLanguage = "auto" | SupportedLanguage | "hinglish";
export type SpeechAnswerLanguage = SupportedLanguage | "hinglish";

export interface SpeechLanguageOption {
	value: SpeechLanguage;
	label: string;
	locale: string;
	answerLanguage?: SpeechAnswerLanguage;
}

const REGIONAL_OPTIONS: SpeechLanguageOption[] = getLanguageCodes().map(
	(code) => ({
		value: code,
		label: SUPPORTED_LANGUAGES[code].nativeName,
		locale: `${code}-IN`,
		answerLanguage: code,
	}),
);

export const SPEECH_LANGUAGE_OPTIONS: SpeechLanguageOption[] = [
	{ value: "auto", label: "Auto", locale: "" },
	...REGIONAL_OPTIONS,
	{
		value: "hinglish",
		label: "Hinglish",
		locale: "en-IN",
		answerLanguage: "hinglish",
	},
];

export const DEFAULT_SPEECH_LANGUAGE: SpeechLanguage = "auto";

export const speechLanguageOption = (value: SpeechLanguage) =>
	SPEECH_LANGUAGE_OPTIONS.find((option) => option.value === value);

export const speechLocale = (
	value: SpeechLanguage,
	browserLanguage: string,
) => {
	const option = speechLanguageOption(value);
	if (option?.locale) {
		return option.locale;
	}
	const code = browserLanguage.split("-")[0]?.toLowerCase() ?? "";
	const regional = SPEECH_LANGUAGE_OPTIONS.find(
		(item) => item.answerLanguage === code,
	);
	return regional?.locale || "en-IN";
};

export const speechAnswerLanguage = (
	value: SpeechLanguage,
): SpeechAnswerLanguage | undefined =>
	speechLanguageOption(value)?.answerLanguage;
