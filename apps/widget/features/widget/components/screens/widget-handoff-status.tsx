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
			className={`flex items-start gap-2 border-b px-4 py-2 text-xs ${
				isOnline
					? "border-emerald-100 bg-emerald-50 text-emerald-800"
					: "border-amber-100 bg-amber-50 text-amber-800"
			}`}
		>
			{isOnline ? (
				<Users aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
			) : (
				<Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
			)}
			<span>
				<span className="font-medium">
					{isOnline ? "Support team online" : "Support team away"}
				</span>
				{" · "}
				{isOnline
					? "Your full transcript was carried over, so you won't need to repeat yourself."
					: "Your full transcript and details are saved. Keep adding anything else here and the team will see it."}
			</span>
		</output>
	);
};
