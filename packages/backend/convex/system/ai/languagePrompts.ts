import {
	type AnswerLanguage,
	isAnswerLanguage,
} from "../../lib/languageDetection";
import {
	buildPedagogyInstructions,
	type PedagogyMode,
} from "../../lib/pedagogy";
import { STRICT_REFUSAL_MESSAGE } from "../../lib/strictGrounding";
import { SEARCH_INTERPRETER_PROMPT, SUPPORT_AGENT_PROMPT } from "./constants";

const LANGUAGE_NAMES: Record<AnswerLanguage, string> = {
	en: "English",
	hi: "Hindi",
	ta: "Tamil",
	te: "Telugu",
	mr: "Marathi",
	bn: "Bengali",
	gu: "Gujarati",
	kn: "Kannada",
	ml: "Malayalam",
	pa: "Punjabi",
	or: "Odia",
	hinglish: "Hinglish",
};

const DIRECTIVES: Record<AnswerLanguage, string> = {
	en: "Respond in clear, natural English.",
	hi: "Respond in Hindi using Devanagari script. Do not switch to English prose.",
	mr: "Respond in Marathi using Devanagari script. Do not switch to English prose.",
	ta: "Respond in Tamil using Tamil script. Do not switch to English prose.",
	te: "Respond in Telugu using Telugu script. Do not switch to English prose.",
	bn: "Respond in Bengali using Bengali script. Do not switch to English prose.",
	gu: "Respond in Gujarati using Gujarati script. Do not switch to English prose.",
	kn: "Respond in Kannada using Kannada script. Do not switch to English prose.",
	ml: "Respond in Malayalam using Malayalam script. Do not switch to English prose.",
	pa: "Respond in Punjabi using Gurmukhi script. Do not switch to English prose.",
	or: "Respond in Odia using Odia script. Do not switch to English prose.",
	hinglish:
		"Respond in natural Hinglish: Hindi grammar and vocabulary written in Latin script, mixed with the English support terms the visitor uses. Do not use Devanagari script.",
};

const NO_ANSWER_MESSAGES: Record<AnswerLanguage, string> = {
	en: "I couldn't find specific information in the official documents. Would you like me to connect you with a human staff member who can help?",
	hi: "मुझे आधिकारिक दस्तावेज़ों में विशिष्ट जानकारी नहीं मिली। क्या आप चाहेंगे कि मैं आपको किसी मानव स्टाफ सदस्य से जोड़ूँ जो आपकी सहायता कर सके?",
	mr: "मला अधिकृत दस्तऐवजांमध्ये विशिष्ट माहिती सापडली नाही. तुम्हाला मदत करू शकणाऱ्या मानवी कर्मचाऱ्याशी मी तुम्हाला जोडू का?",
	ta: "அதிகாரப்பூர்வ ஆவணங்களில் குறிப்பிட்ட தகவலை என்னால் கண்டுபிடிக்க முடியவில்லை. உங்களுக்கு உதவக்கூடிய மனித ஊழியர் ஒருவருடன் உங்களை இணைக்க விரும்புகிறீர்களா?",
	te: "అధికారిక పత్రాలలో నిర్దిష్ట సమాచారాన్ని నేను కనుగొనలేకపోయాను. మీకు సహాయం చేయగల మానవ సిబ్బంది సభ్యుడితో మిమ్మల్ని కలపాలనుకుంటున్నారా?",
	bn: "সরকারি নথিতে নির্দিষ্ট তথ্য আমি খুঁজে পাইনি। আপনি কি এমন একজন মানব কর্মীর সাথে যুক্ত হতে চান যিনি আপনাকে সাহায্য করতে পারেন?",
	gu: "મને સત્તાવાર દસ્તાવેજોમાં ચોક્કસ માહિતી મળી નથી. શું તમે ઈચ્છો છો કે હું તમને મદદ કરી શકે તેવા માનવ સ્ટાફ સભ્ય સાથે જોડું?",
	kn: "ಅಧಿಕೃತ ದಾಖಲೆಗಳಲ್ಲಿ ನಿರ್ದಿಷ್ಟ ಮಾಹಿತಿಯನ್ನು ನನಗೆ ಕಂಡುಹಿಡಿಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಮಗೆ ಸಹಾಯ ಮಾಡಬಲ್ಲ ಮಾನವ ಸಿಬ್ಬಂದಿ ಸದಸ್ಯರೊಂದಿಗೆ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಲು ಬಯಸುವಿರಾ?",
	ml: "ഔദ്യോഗിക രേഖകളിൽ നിർദ്ദിഷ്ട വിവരങ്ങൾ എനിക്ക് കണ്ടെത്താനായില്ല. നിങ്ങളെ സഹായിക്കാൻ കഴിയുന്ന ഒരു മനുഷ്യ സ്റ്റാഫ് അംഗവുമായി ഞാൻ നിങ്ങളെ ബന്ധിപ്പിക്കണമോ?",
	pa: "ਮੈਨੂੰ ਸਰਕਾਰੀ ਦਸਤਾਵੇਜ਼ਾਂ ਵਿੱਚ ਖਾਸ ਜਾਣਕਾਰੀ ਨਹੀਂ ਮਿਲੀ। ਕੀ ਤੁਸੀਂ ਚਾਹੋਗੇ ਕਿ ਮੈਂ ਤੁਹਾਨੂੰ ਉਸ ਮਨੁੱਖੀ ਸਟਾਫ਼ ਮੈਂਬਰ ਨਾਲ ਜੋੜਾਂ ਜੋ ਤੁਹਾਡੀ ਮਦਦ ਕਰ ਸਕੇ?",
	or: "ସରକାରୀ ଦସ୍ତାବିଜରେ ମୁଁ ନିର୍ଦ୍ଦିଷ୍ଟ ସୂଚନା ପାଇଲି ନାହିଁ। ଆପଣଙ୍କୁ ସହାୟତା କରିପାରିବା ଭଳି ଜଣେ ମାନବ କର୍ମଚାରୀଙ୍କ ସହ ମୁଁ ଆପଣଙ୍କୁ ସଂଯୋଗ କରିବି କି?",
	hinglish:
		"Mujhe official documents mein specific information nahi mili. Kya aap chahenge ki main aapko kisi human staff member se connect karun jo aapki help kar sake?",
};

export const buildAgentInstructions = (
	language: string | null | undefined,
	strictGrounded = false,
	pedagogy?: PedagogyMode | null,
): string => {
	const resolved = isAnswerLanguage(language) ? language : "en";
	const pedagogyInstructions = buildPedagogyInstructions(pedagogy);
	const instructions = [
		SUPPORT_AGENT_PROMPT,
		SEARCH_INTERPRETER_PROMPT,
		"## Response Language",
		`The visitor's detected language is ${LANGUAGE_NAMES[resolved]} (${resolved}).`,
		DIRECTIVES[resolved],
		"Write every user-facing sentence in this language, including greetings, clarifying questions, escalation offers, and refusals.",
		"Keep product names, document titles, URLs, numbers, amounts, and dates exactly as written. If a tool, source document, or error message is in another language, translate its meaning instead of copying it.",
		`When search finds nothing or the tool reports no answer, respond exactly with: "${NO_ANSWER_MESSAGES[resolved]}"`,
		...(pedagogyInstructions ? [pedagogyInstructions] : []),
	];

	if (strictGrounded) {
		instructions.push(
			"## Strict Grounded Mode",
			`Only state facts that appear in searchTool results. If searchTool returns a result with strictRefusal set to true, respond exactly with "${STRICT_REFUSAL_MESSAGE}" and nothing else. Do not add a human handoff offer to this reply; the conversation has already been escalated.`,
		);
	}

	return instructions.join("\n");
};
