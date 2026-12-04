import { v } from "convex/values";

export const SUPPORTED_LANGUAGE_CODES = [
	"en",
	"hi",
	"ta",
	"te",
	"mr",
	"bn",
	"gu",
	"kn",
	"ml",
	"pa",
	"or",
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGE_CODES)[number];

export type AnswerLanguage = SupportedLanguage | "hinglish";

export const answerLanguageValidator = v.union(
	v.literal("en"),
	v.literal("hi"),
	v.literal("ta"),
	v.literal("te"),
	v.literal("mr"),
	v.literal("bn"),
	v.literal("gu"),
	v.literal("kn"),
	v.literal("ml"),
	v.literal("pa"),
	v.literal("or"),
	v.literal("hinglish"),
);

export interface LanguageDetection {
	language: AnswerLanguage;
	confidence: number;
	mixed: boolean;
}

const SCRIPT_RANGES: ReadonlyArray<{
	language: SupportedLanguage;
	start: number;
	end: number;
}> = [
	{ language: "hi", start: 0x0900, end: 0x097f },
	{ language: "bn", start: 0x0980, end: 0x09ff },
	{ language: "pa", start: 0x0a00, end: 0x0a7f },
	{ language: "gu", start: 0x0a80, end: 0x0aff },
	{ language: "or", start: 0x0b00, end: 0x0b7f },
	{ language: "ta", start: 0x0b80, end: 0x0bff },
	{ language: "te", start: 0x0c00, end: 0x0c7f },
	{ language: "kn", start: 0x0c80, end: 0x0cff },
	{ language: "ml", start: 0x0d00, end: 0x0d7f },
];

const LATIN_LETTER = /^[A-Za-z\u00c0-\u024f]$/;

const wordSet = (words: string) => new Set(words.trim().split(/\s+/));

const HINDI_WORDS = wordSet(`
	है हैं क्या कैसे कौन कहाँ कहां कब क्यों क्यूँ नहीं नही मुझे मेरा मेरी मेरे
	आप आपका आपकी आपके तुम तुम्हारा तुम्हारी हम हमारा हमारी चाहिए मिलेगा मिलेगी
	सकता सकते सकती कितना कितने कितनी करना करो करते करता बताओ बताइए बता पैसा पैसे
	आज कल अभी भाई यार हाँ हां मतलब कृपया धन्यवाद शुक्रिया ठीक काम होगा होगी कर
	करूँ करूं दस्तावेज़ दस्तावेज जानकारी सहायता मदद नीति भुगतान बिल देय तक भरना का
`);

const MARATHI_WORDS = wordSet(`
	आहे आहेत काय कसे कसा कशी किती मला माझा माझी माझे तुमचा तुमची तुमचे आपला
	आपली आपले नाही होय पाहिजे करा करू शकता शकते मिळेल कुठे केव्हा आणि पण माहिती
	मदत धन्यवाद कृपया ठीक काम होईल बिल देय तारीख पैसे आज उद्या आता कधी भरायचे
	कोणती लागतात येते भरता शिष्यवृत्ती
`);

const HINGLISH_WORDS = wordSet(`
	kya hai hain kaise kaun kaunse kahan kahaan kab kyun kyon nahi nahin mujhe mera
	meri mere aap aapka aapki aapke tum tumhara tumhari hum humara humari chahiye
	milega milegi milta sakta sakte sakti kitna kitne kitni karna karo karte karta
	batao bataiye bata dedo paisa paise aaj kal abhi bhai yaar haan matlab kripya
	dhanyavaad shukriya theek thik kaam hoga hogi kar karun karoon bharna bharne tak
	jama hoon kare ho gaya
`);

const STRONG_HINGLISH_WORDS = wordSet(`
	kya hai hain nahi nahin chahiye mujhe mera meri kaise kab kahan kitna kitne
	batao milega sakta haan theek thik
`);

const isLatinLetter = (char: string) => LATIN_LETTER.test(char);

const countLetters = (text: string) => {
	const counts = new Map<SupportedLanguage, number>();
	let latin = 0;
	let total = 0;
	for (const char of text) {
		const code = char.codePointAt(0);
		if (code === undefined) continue;
		const range = SCRIPT_RANGES.find(
			({ start, end }) => code >= start && code <= end,
		);
		if (range) {
			counts.set(range.language, (counts.get(range.language) ?? 0) + 1);
			total += 1;
		} else if (isLatinLetter(char)) {
			latin += 1;
			total += 1;
		}
	}
	return { counts, latin, total };
};

const dominantScript = (counts: Map<SupportedLanguage, number>) => {
	let language: SupportedLanguage | null = null;
	let count = 0;
	for (const [code, value] of counts) {
		if (value > count) {
			language = code;
			count = value;
		}
	}
	return { language, count };
};

const analyzeDevanagari = (
	text: string,
): { language: "hi" | "mr"; signal: boolean } => {
	const tokens = text.match(/[\u0900-\u097f]+/g) ?? [];
	let hindi = 0;
	let marathi = 0;
	for (const token of tokens) {
		if (HINDI_WORDS.has(token)) hindi += 1;
		if (MARATHI_WORDS.has(token)) marathi += 1;
	}
	return {
		language: marathi > hindi ? "mr" : "hi",
		signal: hindi + marathi > 0,
	};
};

const latinTokens = (text: string) =>
	text.toLowerCase().match(/[a-z][a-z']*/g) ?? [];

const round = (value: number) => Math.round(value * 100) / 100;

export const isAnswerLanguage = (
	value: string | null | undefined,
): value is AnswerLanguage =>
	value === "hinglish" ||
	(value !== null &&
		value !== undefined &&
		(SUPPORTED_LANGUAGE_CODES as readonly string[]).includes(value));

export const detectLanguage = (text: string): LanguageDetection => {
	const { counts, latin, total } = countLetters(text);
	if (total === 0) {
		return { language: "en", confidence: 0.4, mixed: false };
	}

	const dominant = dominantScript(counts);
	const scriptShare = dominant.count / total;
	const devanagari =
		dominant.language === "hi" ? analyzeDevanagari(text) : null;
	const scriptIsPrimary =
		dominant.language === "hi"
			? scriptShare >= 0.5 ||
				(scriptShare >= 0.15 && dominant.count >= 4 && devanagari?.signal)
			: scriptShare >= 0.3;

	if (dominant.language && scriptIsPrimary) {
		return {
			language: devanagari?.language ?? dominant.language,
			confidence: round(Math.min(0.99, 0.55 + scriptShare * 0.4)),
			mixed: latin / total >= 0.15 || counts.size > 1,
		};
	}

	const tokens = latinTokens(text);
	const hits = new Set(tokens.filter((token) => HINGLISH_WORDS.has(token)));
	const strongHit = tokens.some((token) => STRONG_HINGLISH_WORDS.has(token));
	const hinglish =
		hits.size >= 2 || (hits.size >= 1 && strongHit && tokens.length <= 4);

	if (hinglish) {
		return {
			language: "hinglish",
			confidence: round(Math.min(0.95, 0.5 + hits.size * 0.1)),
			mixed: true,
		};
	}

	return {
		language: "en",
		confidence: round(
			Math.min(0.9, 0.55 + Math.min(tokens.length, 10) * 0.025),
		),
		mixed: counts.size > 0,
	};
};
