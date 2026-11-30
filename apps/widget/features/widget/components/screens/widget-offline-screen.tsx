"use client";

import { Button } from "@workspace/ui";
import { WifiOffIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNetworkStatus } from "@/features/widget/hooks/use-network-status";
import { backoffDelay } from "@/features/widget/lib/backoff";

const MAX_RETRIES = 6;

export const WidgetOfflineScreen = ({ onRetry }: { onRetry: () => void }) => {
	const isOnline = useNetworkStatus();
	const [attempt, setAttempt] = useState(0);
	const [secondsLeft, setSecondsLeft] = useState(0);
	const autoRetryRef = useRef(false);

	const fireAutoRetry = useCallback(() => {
		if (autoRetryRef.current) return;
		autoRetryRef.current = true;
		onRetry();
	}, [onRetry]);

	useEffect(() => {
		if (isOnline) fireAutoRetry();
	}, [isOnline, fireAutoRetry]);

	useEffect(() => {
		if (isOnline || attempt >= MAX_RETRIES) return;
		const delayMs = backoffDelay(attempt);
		setSecondsLeft(Math.ceil(delayMs / 1000));
		const timer = setTimeout(() => {
			setAttempt((current) => current + 1);
			if (navigator.onLine) fireAutoRetry();
		}, delayMs);
		return () => clearTimeout(timer);
	}, [attempt, isOnline, fireAutoRetry]);

	const status = isOnline
		? "Reconnecting..."
		: attempt >= MAX_RETRIES
			? "Still offline. Check your connection and try again."
			: `Retrying in ${secondsLeft}s...`;

	return (
		<div className="flex h-full w-full flex-col items-center justify-center gap-6 bg-background p-8 text-center text-foreground animate-in fade-in duration-500">
			<div className="flex size-20 items-center justify-center rounded-full bg-muted text-muted-foreground ring-1 ring-border">
				<WifiOffIcon className="size-8" strokeWidth={1.5} />
			</div>
			<div className="max-w-[260px] space-y-2">
				<h3 className="text-lg font-semibold tracking-tight">
					You&apos;re offline
				</h3>
				<p
					role="status"
					aria-live="polite"
					className="text-sm leading-relaxed text-muted-foreground"
				>
					{isOnline
						? "Connection restored. Getting the chat ready..."
						: "We couldn't reach the chat service. We'll keep trying while you wait."}
				</p>
			</div>
			<Button onClick={onRetry} variant="outline" className="rounded-xl">
				Try again
			</Button>
			<p className="text-xs text-muted-foreground">{status}</p>
		</div>
	);
};
