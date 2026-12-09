"use client";

import type { OperatorAvailability } from "@workspace/backend/types";
import { Clock, Users } from "lucide-react";
import { useEffect, useState } from "react";

const REFRESH_MS = 30_000;

export const WidgetHandoffStatus = ({
	availability,
	humanControlled,
}: {
	availability?: OperatorAvailability;
	humanControlled?: boolean;
}) => {
	const [now, setNow] = useState(() => Date.now());

	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), REFRESH_MS);
		return () => window.clearInterval(timer);
	}, []);

	if (!humanControlled) return null;

	const isOnline =
		availability?.status === "online" &&
		availability.availableLastSeenAt !== null &&
		availability.availableLastSeenAt !== undefined &&
		now - availability.availableLastSeenAt < availability.windowMs;

	return (
		<output
			aria-live="polite"
			className="flex items-start gap-2 border-b border-hairline bg-surface-2 px-4 py-2 text-xs text-foreground"
		>
			{isOnline ? (
				<Users
					aria-hidden="true"
					className="mt-0.5 size-4 shrink-0 text-success"
				/>
			) : (
				<Clock
					aria-hidden="true"
					className="mt-0.5 size-4 shrink-0 text-warning"
				/>
			)}
			<span>
				<span className="font-medium">
					{isOnline ? "Support team online" : "Support team away"}
				</span>
				{" · "}
				{isOnline
					? "Your transcript carried over, so you won't need to repeat yourself."
					: "Your transcript and details are saved. Keep adding anything here and the team will see it."}
			</span>
		</output>
	);
};
