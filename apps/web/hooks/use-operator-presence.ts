"use client";

import { api } from "@workspace/backend/api";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";

const HEARTBEAT_INTERVAL_MS = 45_000;

export type OperatorPresenceStatus = "available" | "away";

export const useOperatorPresence = () => {
	const myRole = useQuery(api.private.memberships.myRole);
	const presence = useQuery(api.private.presence.getMine);
	const heartbeat = useMutation(api.private.presence.heartbeat);
	const setPresenceStatus = useMutation(api.private.presence.setStatus);
	const [isUpdating, setIsUpdating] = useState(false);

	const canSetStatus =
		myRole !== undefined &&
		(myRole.role === "admin" || myRole.role === "operator");

	useEffect(() => {
		if (!canSetStatus) return;

		const sendHeartbeat = () => {
			void heartbeat({}).catch(() => undefined);
		};
		sendHeartbeat();
		const timer = window.setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);
		const onVisibilityChange = () => {
			if (document.visibilityState === "visible") {
				sendHeartbeat();
			}
		};
		document.addEventListener("visibilitychange", onVisibilityChange);

		return () => {
			window.clearInterval(timer);
			document.removeEventListener("visibilitychange", onVisibilityChange);
		};
	}, [canSetStatus, heartbeat]);

	const updateStatus = async (status: OperatorPresenceStatus) => {
		setIsUpdating(true);
		try {
			await setPresenceStatus({ status });
		} finally {
			setIsUpdating(false);
		}
	};

	return {
		canSetStatus,
		isUpdating,
		status: presence?.status ?? "available",
		updateStatus,
	};
};
