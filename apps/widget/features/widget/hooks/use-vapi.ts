import Vapi from "@vapi-ai/web";
import { useAtomValue } from "jotai";
import { useEffect, useState } from "react";
import {
	vapiSecretsAtom,
	widgetOpenAtom,
	widgetSettingsAtom,
} from "../atoms/widget-atoms";

interface TranscriptMessage {
	role: "user" | "assistant";
	text: string;
}

interface VapiTranscriptMessage {
	type?: string;
	transcriptType?: string;
	role?: string;
	transcript?: string;
}

export const useVapi = () => {
	const vapiSecrets = useAtomValue(vapiSecretsAtom);
	const widgetSettings = useAtomValue(widgetSettingsAtom);
	const isWidgetOpen = useAtomValue(widgetOpenAtom);
	const [vapi, setVapi] = useState<Vapi | null>(null);
	const [isConnected, setIsConnected] = useState(false);
	const [isConnecting, setIsConnecting] = useState(false);
	const [isSpeaking, setIsSpeaking] = useState(false);
	const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
	const [error, setError] = useState<Error | null>(null);

	useEffect(() => {
		if (!vapiSecrets) {
			return;
		}
		const vapiInstance = new Vapi(vapiSecrets.publicApiKey);
		setVapi(vapiInstance);

		const handleCallStart = () => {
			setIsConnected(true);
			setIsConnecting(false);
			setTranscript([]);
			setError(null);
		};
		const handleCallEnd = () => {
			setIsConnected(false);
			setIsConnecting(false);
			setIsSpeaking(false);
		};
		const handleSpeechStart = () => {
			setIsSpeaking(true);
		};
		const handleSpeechEnd = () => {
			setIsSpeaking(false);
		};
		const handleError = (error: Error) => {
			console.error("Vapi error:", error);
			setError(error);
			setIsConnecting(false);
		};
		const handleMessage = (message: VapiTranscriptMessage) => {
			if (message.type === "transcript" && message.transcriptType === "final") {
				setTranscript((prev) => [
					...prev,
					{
						role: message.role === "user" ? "user" : "assistant",
						text: message.transcript ?? "",
					},
				]);
			}
		};

		vapiInstance.on("call-start", handleCallStart);
		vapiInstance.on("call-end", handleCallEnd);
		vapiInstance.on("speech-start", handleSpeechStart);
		vapiInstance.on("speech-end", handleSpeechEnd);
		vapiInstance.on("error", handleError);
		vapiInstance.on("message", handleMessage);

		return () => {
			vapiInstance.removeListener("call-start", handleCallStart);
			vapiInstance.removeListener("call-end", handleCallEnd);
			vapiInstance.removeListener("speech-start", handleSpeechStart);
			vapiInstance.removeListener("speech-end", handleSpeechEnd);
			vapiInstance.removeListener("error", handleError);
			vapiInstance.removeListener("message", handleMessage);
			vapiInstance.stop();
		};
	}, [vapiSecrets]);

	useEffect(() => {
		if (!isWidgetOpen && vapi) {
			vapi.stop();
			setIsConnected(false);
			setIsConnecting(false);
			setIsSpeaking(false);
			setError(null);
		}
	}, [isWidgetOpen, vapi]);

	const startCall = () => {
		if (!vapiSecrets || !widgetSettings?.vapiSettings?.assistantId || !vapi) {
			return;
		}
		setIsConnecting(true);
		void vapi.start(widgetSettings.vapiSettings.assistantId).catch(() => {
			setIsConnecting(false);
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
