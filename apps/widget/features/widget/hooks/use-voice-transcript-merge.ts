import { api } from "@workspace/backend/api";
import { useAction } from "convex/react";
import { ConvexError } from "convex/values";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	contactSessionIdAtomFamily,
	conversationIdAtom,
	organizationIdAtom,
	type PendingVoiceMerge,
	pendingVoiceMergeAtomFamily,
	screenAtom,
} from "../atoms/widget-atoms";
import { getErrorMessage } from "../components/screens/widget-chat-utils";

const MAX_RETRIES = 40;
const RETRY_DELAY_MS = 3000;

const isTransientMergeError = (error: unknown) => {
	if (!(error instanceof ConvexError)) return true;
	const data = error.data;
	if (!data || typeof data !== "object" || !("code" in data)) return true;
	const code = (data as { code?: unknown }).code;
	return code === "PROVIDER_UNAVAILABLE";
};

export interface VoiceTranscriptMergeState {
	pendingMerge: PendingVoiceMerge | null;
	isMerging: boolean;
	mergeError: string | null;
	handleCallStarted: (payload: { callId: string; callTicket: string }) => void;
	handleCallEnded: (payload: { callId: string; callTicket: string }) => void;
	retryMerge: () => void;
	discardMerge: () => void;
	clearMergeError: () => void;
}

export const useVoiceTranscriptMerge = (): VoiceTranscriptMergeState => {
	const screen = useAtomValue(screenAtom);
	const setScreen = useSetAtom(screenAtom);
	const conversationId = useAtomValue(conversationIdAtom);
	const setConversationId = useSetAtom(conversationIdAtom);
	const organizationId = useAtomValue(organizationIdAtom);
	const contactSessionId = useAtomValue(
		contactSessionIdAtomFamily(organizationId || ""),
	);
	const [pendingMerge, setPendingMerge] = useAtom(
		pendingVoiceMergeAtomFamily(organizationId || ""),
	);
	const mergeTranscript = useAction(api.public.voice.mergeTranscript);
	const [isMerging, setIsMerging] = useState(false);
	const [mergeError, setMergeError] = useState<string | null>(null);
	const isMergingRef = useRef(false);
	const retryTimerRef = useRef<number | null>(null);
	const retryCountRef = useRef(0);
	const resumedRef = useRef(false);
	const mergeRef = useRef<(payload: PendingVoiceMerge) => void>(
		() => undefined,
	);

	const clearRetry = useCallback(() => {
		if (retryTimerRef.current !== null) {
			window.clearTimeout(retryTimerRef.current);
			retryTimerRef.current = null;
		}
	}, []);

	const scheduleRetry = useCallback((payload: PendingVoiceMerge) => {
		if (retryCountRef.current >= MAX_RETRIES) {
			return false;
		}
		retryCountRef.current += 1;
		retryTimerRef.current = window.setTimeout(() => {
			retryTimerRef.current = null;
			mergeRef.current(payload);
		}, RETRY_DELAY_MS);
		return true;
	}, []);

	const mergeCall = useCallback(
		async (payload: PendingVoiceMerge) => {
			if (isMergingRef.current) {
				return;
			}
			clearRetry();
			isMergingRef.current = true;
			setIsMerging(true);
			setMergeError(null);
			setPendingMerge(payload);
			try {
				const result = await mergeTranscript({
					contactSessionId: payload.contactSessionId,
					callId: payload.callId,
					callTicket: payload.callTicket,
					...(payload.conversationId
						? { conversationId: payload.conversationId }
						: {}),
				});
				if (result.status === "pending" || result.status === "in_progress") {
					if (scheduleRetry(payload)) {
						setMergeError("The call is still finishing. Retrying shortly...");
					} else {
						setMergeError("We couldn't save the call yet. Please try again.");
					}
					return;
				}
				if (result.status === "failed") {
					if (result.retryable) scheduleRetry(payload);
					setMergeError(result.reason);
					return;
				}
				clearRetry();
				retryCountRef.current = 0;
				if (result.status === "empty") {
					setPendingMerge(null);
					setMergeError("No conversation was recorded during this call.");
					return;
				}
				setConversationId(result.conversationId);
				setPendingMerge(null);
				setScreen("chat");
			} catch (error) {
				if (isTransientMergeError(error) && scheduleRetry(payload)) {
					setMergeError("The call transcript is temporarily unavailable.");
				} else {
					setMergeError(
						getErrorMessage(
							error,
							"We couldn't save your call transcript. Please try again.",
						),
					);
				}
			} finally {
				isMergingRef.current = false;
				setIsMerging(false);
			}
		},
		[
			clearRetry,
			mergeTranscript,
			scheduleRetry,
			setConversationId,
			setPendingMerge,
			setScreen,
		],
	);

	useEffect(() => {
		mergeRef.current = (payload) => {
			void mergeCall(payload);
		};
	}, [mergeCall]);

	useEffect(() => {
		if (resumedRef.current || !pendingMerge) {
			return;
		}
		resumedRef.current = true;
		void mergeCall(pendingMerge);
	}, [pendingMerge, mergeCall]);

	useEffect(() => {
		if (pendingMerge && screen === "selection") {
			setScreen("voice");
		}
	}, [pendingMerge, screen, setScreen]);

	useEffect(() => {
		const handleOnline = () => {
			if (!pendingMerge || isMergingRef.current) {
				return;
			}
			retryCountRef.current = 0;
			void mergeCall(pendingMerge);
		};
		window.addEventListener("online", handleOnline);
		return () => window.removeEventListener("online", handleOnline);
	}, [pendingMerge, mergeCall]);

	useEffect(
		() => () => {
			clearRetry();
		},
		[clearRetry],
	);

	const handleCallStarted = useCallback(
		(payload: { callId: string; callTicket: string }) => {
			if (!contactSessionId) {
				return;
			}
			resumedRef.current = true;
			setMergeError(null);
			setPendingMerge({
				callId: payload.callId,
				callTicket: payload.callTicket,
				contactSessionId,
				...(conversationId ? { conversationId } : {}),
			});
		},
		[contactSessionId, conversationId, setPendingMerge],
	);

	const handleCallEnded = useCallback(
		(payload: { callId: string; callTicket: string }) => {
			if (!contactSessionId) {
				setMergeError(
					"Your session has expired. Refresh the page and try again.",
				);
				return;
			}
			const target =
				pendingMerge?.callId === payload.callId &&
				pendingMerge.callTicket === payload.callTicket
					? pendingMerge
					: {
							callId: payload.callId,
							callTicket: payload.callTicket,
							contactSessionId,
							...(conversationId ? { conversationId } : {}),
						};
			void mergeCall(target);
		},
		[contactSessionId, conversationId, mergeCall, pendingMerge],
	);

	const retryMerge = () => {
		clearRetry();
		retryCountRef.current = 0;
		if (pendingMerge) {
			void mergeCall(pendingMerge);
		}
	};

	const discardMerge = () => {
		clearRetry();
		retryCountRef.current = 0;
		setPendingMerge(null);
		setMergeError(null);
	};

	const clearMergeError = () => {
		setMergeError(null);
	};

	return {
		pendingMerge,
		isMerging,
		mergeError,
		handleCallStarted,
		handleCallEnded,
		retryMerge,
		discardMerge,
		clearMergeError,
	};
};
