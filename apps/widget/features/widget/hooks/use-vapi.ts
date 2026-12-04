import Vapi from "@vapi-ai/web";
import { api } from "@workspace/backend/api";
import { useMutation } from "convex/react";
import { useAtomValue } from "jotai";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	contactSessionIdAtomFamily,
	conversationIdAtom,
	organizationIdAtom,
	vapiSecretsAtom,
	widgetOpenAtom,
	widgetSettingsAtom,
} from "../atoms/widget-atoms";

interface TranscriptMessage {
	role: "user" | "assistant";
	text: string;
	timestamp?: number;
}

interface VapiTranscriptMessage {
	type?: string;
	transcriptType?: string;
	role?: string;
	transcript?: string;
	timestamp?: number;
}

interface CallPayload {
	callId: string;
	callTicket: string;
}

interface Options {
	onCallEnded?: (payload: CallPayload) => void | Promise<void>;
	onCallStarted?: (payload: CallPayload) => void;
}

export const useVapi = ({ onCallEnded, onCallStarted }: Options = {}) => {
	const vapiSecrets = useAtomValue(vapiSecretsAtom);
	const widgetSettings = useAtomValue(widgetSettingsAtom);
	const isWidgetOpen = useAtomValue(widgetOpenAtom);
	const organizationId = useAtomValue(organizationIdAtom);
	const conversationId = useAtomValue(conversationIdAtom);
	const contactSessionId = useAtomValue(
		contactSessionIdAtomFamily(organizationId || ""),
	);
	const createCallTicket = useMutation(api.public.voiceTicket.create);
	const [vapi, setVapi] = useState<Vapi | null>(null);
	const [isConnected, setIsConnected] = useState(false);
	const [isConnecting, setIsConnecting] = useState(false);
	const [isSpeaking, setIsSpeaking] = useState(false);
	const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
	const [error, setError] = useState<Error | null>(null);
	const transcriptRef = useRef<TranscriptMessage[]>([]);
	const callIdRef = useRef<string | null>(null);
	const callTicketRef = useRef<string | null>(null);
	const callEndedRef = useRef(false);
	const callSequenceRef = useRef(0);
	const onCallEndedRef = useRef(onCallEnded);
	const onCallStartedRef = useRef(onCallStarted);

	const flushCall = useCallback(() => {
		const callId = callIdRef.current;
		const callTicket = callTicketRef.current;
		callIdRef.current = null;
		callTicketRef.current = null;
		transcriptRef.current = [];
		if (!callId || !callTicket) {
			return;
		}
		void Promise.resolve(
			onCallEndedRef.current?.({ callId, callTicket }),
		).catch((callbackError: unknown) => {
			console.error("Failed to queue voice transcript merge:", callbackError);
		});
	}, []);

	useEffect(() => {
		onCallEndedRef.current = onCallEnded;
		onCallStartedRef.current = onCallStarted;
	}, [onCallEnded, onCallStarted]);

	const recordCallId = useCallback(
		(callId: string) => {
			const callTicket = callTicketRef.current;
			if (!callTicket) {
				return;
			}
			const isFirst = callIdRef.current === null;
			callIdRef.current = callId;
			if (isFirst) {
				onCallStartedRef.current?.({ callId, callTicket });
			}
			if (callEndedRef.current) {
				flushCall();
			}
		},
		[flushCall],
	);

	useEffect(() => {
		if (!vapiSecrets?.publicApiKey?.trim()) {
			return;
		}
		const vapiInstance = new Vapi(vapiSecrets.publicApiKey);
		setVapi(vapiInstance);

		const handleCallStart = () => {
			callEndedRef.current = false;
			setIsConnected(true);
			setIsConnecting(false);
			setTranscript([]);
			transcriptRef.current = [];
			setError(null);
		};
		const handleCallStartSuccess = (event: { callId?: string }) => {
			if (event.callId) {
				recordCallId(event.callId);
			}
		};
		const handleCallEnd = () => {
			callEndedRef.current = true;
			setIsConnected(false);
			setIsConnecting(false);
			setIsSpeaking(false);
			flushCall();
		};
		const handleSpeechStart = () => {
			setIsSpeaking(true);
		};
		const handleSpeechEnd = () => {
			setIsSpeaking(false);
		};
		const handleError = (error: unknown) => {
			const nextError =
				error instanceof Error ? error : new Error("Voice call failed");
			console.error("Vapi error:", nextError);
			setError(nextError);
			setIsConnected(false);
			setIsConnecting(false);
			setIsSpeaking(false);
			callEndedRef.current = true;
			flushCall();
			vapiInstance.stop();
		};
		const handleCallStartFailed = (event: { error?: string }) => {
			setError(new Error(event.error || "The voice call couldn't connect."));
			setIsConnected(false);
			setIsConnecting(false);
			setIsSpeaking(false);
			callEndedRef.current = true;
			flushCall();
			vapiInstance.stop();
		};
		const handleMessage = (message: VapiTranscriptMessage) => {
			if (
				!callIdRef.current ||
				message.type !== "transcript" ||
				message.transcriptType !== "final"
			) {
				return;
			}
			const text = (message.transcript ?? "").trim();
			if (text.length === 0) {
				return;
			}
			const item: TranscriptMessage = {
				role: message.role === "user" ? "user" : "assistant",
				text,
				...(message.timestamp === undefined
					? {}
					: { timestamp: message.timestamp }),
			};
			const previous = transcriptRef.current.at(-1);
			if (
				previous?.role === item.role &&
				previous.text === item.text &&
				previous.timestamp === item.timestamp
			) {
				return;
			}
			transcriptRef.current = [...transcriptRef.current, item];
			setTranscript((current) => [...current, item]);
		};

		vapiInstance.on("call-start", handleCallStart);
		vapiInstance.on("call-start-success", handleCallStartSuccess);
		vapiInstance.on("call-end", handleCallEnd);
		vapiInstance.on("speech-start", handleSpeechStart);
		vapiInstance.on("speech-end", handleSpeechEnd);
		vapiInstance.on("error", handleError);
		vapiInstance.on("call-start-failed", handleCallStartFailed);
		vapiInstance.on("message", handleMessage);

		return () => {
			vapiInstance.removeListener("call-start", handleCallStart);
			vapiInstance.removeListener("call-start-success", handleCallStartSuccess);
			vapiInstance.removeListener("call-end", handleCallEnd);
			vapiInstance.removeListener("speech-start", handleSpeechStart);
			vapiInstance.removeListener("speech-end", handleSpeechEnd);
			vapiInstance.removeListener("error", handleError);
			vapiInstance.removeListener("call-start-failed", handleCallStartFailed);
			vapiInstance.removeListener("message", handleMessage);
			flushCall();
			vapiInstance.stop();
		};
	}, [vapiSecrets, flushCall, recordCallId]);

	useEffect(() => {
		if (!isWidgetOpen && vapi) {
			vapi.stop();
			flushCall();
			setIsConnected(false);
			setIsConnecting(false);
			setIsSpeaking(false);
			setError(null);
		}
	}, [isWidgetOpen, vapi, flushCall]);

	const startCall = () => {
		const assistantId = widgetSettings?.vapiSettings.assistantId?.trim();
		const publicApiKey = vapiSecrets?.publicApiKey?.trim();
		if (
			!publicApiKey ||
			!assistantId ||
			!vapi ||
			!contactSessionId ||
			!organizationId
		) {
			setError(new Error("Voice is not configured."));
			setIsConnecting(false);
			return;
		}
		flushCall();
		vapi.stop();
		callSequenceRef.current += 1;
		const sequence = callSequenceRef.current;
		setTranscript([]);
		transcriptRef.current = [];
		callIdRef.current = null;
		callTicketRef.current = null;
		callEndedRef.current = false;
		setError(null);
		setIsConnecting(true);
		void createCallTicket({
			contactSessionId,
			...(conversationId ? { conversationId } : {}),
		})
			.then(({ ticket }) => {
				if (callSequenceRef.current !== sequence) {
					return null;
				}
				callTicketRef.current = ticket;
				return vapi.start(assistantId, {
					metadata: { callTicket: ticket },
				});
			})
			.then((call) => {
				if (callSequenceRef.current !== sequence) {
					return;
				}
				if (call?.id) {
					recordCallId(call.id);
					return;
				}
				if (!callIdRef.current) {
					setIsConnecting(false);
					setError(new Error("The voice call couldn't be connected."));
				}
			})
			.catch(() => {
				if (callSequenceRef.current !== sequence) {
					return;
				}
				callTicketRef.current = null;
				setIsConnecting(false);
				setError(new Error("The voice call couldn't be connected."));
			});
	};

	const endCall = () => {
		if (vapi) {
			vapi.stop();
		}
	};
	return {
		isSpeaking,
		isConnected,
		isConnecting,
		error,
		transcript,
		startCall,
		endCall,
	};
};
