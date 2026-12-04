"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
	transcript: string;
	confidence: number;
}

interface SpeechRecognitionResultLike {
	isFinal: boolean;
	length: number;
	[index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
	length: number;
	[index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
	resultIndex: number;
	results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
	error: string;
}

interface SpeechRecognitionLike {
	lang: string;
	continuous: boolean;
	interimResults: boolean;
	maxAlternatives: number;
	start: () => void;
	stop: () => void;
	abort: () => void;
	onstart: (() => void) | null;
	onend: (() => void) | null;
	onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
	onresult: ((event: SpeechRecognitionEventLike) => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface SpeechWindow {
	SpeechRecognition?: SpeechRecognitionConstructor;
	webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

const getSpeechRecognition = (): SpeechRecognitionConstructor | null => {
	if (typeof window === "undefined") {
		return null;
	}
	const speechWindow = window as unknown as SpeechWindow;
	return (
		speechWindow.SpeechRecognition ??
		speechWindow.webkitSpeechRecognition ??
		null
	);
};

const speechErrorMessage = (code: string) => {
	switch (code) {
		case "not-allowed":
		case "service-not-allowed":
			return "Microphone access was blocked. Allow it in your browser settings.";
		case "audio-capture":
			return "No microphone was found. Check your device and try again.";
		case "network":
			return "Voice input needs a network connection. Check your signal.";
		default:
			return "Voice input stopped. Please try again.";
	}
};

interface Options {
	language: string;
	onTranscript: (text: string) => void;
}

export const useSpeechToText = ({ language, onTranscript }: Options) => {
	const [isSupported, setIsSupported] = useState(false);
	const [isListening, setIsListening] = useState(false);
	const [interimTranscript, setInterimTranscript] = useState("");
	const [error, setError] = useState<string | null>(null);
	const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
	const onTranscriptRef = useRef(onTranscript);
	const interimRef = useRef("");
	const languageRef = useRef(language);

	useEffect(() => {
		onTranscriptRef.current = onTranscript;
	}, [onTranscript]);

	useEffect(() => {
		languageRef.current = language;
	}, [language]);

	useEffect(() => {
		setIsSupported(getSpeechRecognition() !== null);
	}, []);

	useEffect(
		() => () => {
			const recognition = recognitionRef.current;
			recognitionRef.current = null;
			if (!recognition) {
				return;
			}
			recognition.onstart = null;
			recognition.onend = null;
			recognition.onerror = null;
			recognition.onresult = null;
			recognition.abort();
		},
		[],
	);

	const updateInterim = useCallback((text: string) => {
		interimRef.current = text;
		setInterimTranscript(text);
	}, []);

	const commitInterim = useCallback(() => {
		const text = interimRef.current.trim();
		interimRef.current = "";
		setInterimTranscript("");
		if (text.length > 0) {
			onTranscriptRef.current(text);
		}
	}, []);

	const stop = useCallback(() => {
		setIsListening(false);
		const recognition = recognitionRef.current;
		recognitionRef.current = null;
		commitInterim();
		if (recognition) {
			recognition.abort();
		}
	}, [commitInterim]);

	const start = useCallback(() => {
		const Recognition = getSpeechRecognition();
		if (!Recognition) {
			setError("Voice input isn't supported in this browser.");
			return;
		}
		recognitionRef.current?.abort();
		const recognition = new Recognition();
		recognitionRef.current = recognition;
		recognition.lang = languageRef.current;
		recognition.continuous = true;
		recognition.interimResults = true;
		recognition.maxAlternatives = 1;
		recognition.onstart = () => {
			if (recognitionRef.current !== recognition) {
				return;
			}
			setIsListening(true);
			setError(null);
		};
		recognition.onresult = (event) => {
			if (recognitionRef.current !== recognition) {
				return;
			}
			let interim = "";
			let final = "";
			for (
				let index = event.resultIndex;
				index < event.results.length;
				index += 1
			) {
				const result = event.results[index];
				if (!result) {
					continue;
				}
				const text = result[0]?.transcript ?? "";
				if (result.isFinal) {
					final += text;
				} else {
					interim += text;
				}
			}
			if (final.trim().length > 0) {
				onTranscriptRef.current(final.trim());
			}
			updateInterim(interim.trim());
		};
		recognition.onerror = (event) => {
			if (recognitionRef.current !== recognition) {
				return;
			}
			if (event.error === "aborted" || event.error === "no-speech") {
				return;
			}
			setError(speechErrorMessage(event.error));
			setIsListening(false);
		};
		recognition.onend = () => {
			if (recognitionRef.current !== recognition) {
				return;
			}
			setIsListening(false);
			commitInterim();
			recognitionRef.current = null;
		};
		try {
			recognition.start();
		} catch {
			recognitionRef.current = null;
			setError("Voice input couldn't start. Please try again.");
		}
	}, [commitInterim, updateInterim]);

	const toggle = useCallback(() => {
		if (recognitionRef.current) {
			stop();
			return;
		}
		start();
	}, [start, stop]);

	return {
		isSupported,
		isListening,
		interimTranscript,
		error,
		start,
		stop,
		commitInterim,
		toggle,
	};
};
