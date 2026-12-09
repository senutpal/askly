"use client";

import { Badge } from "@workspace/ui";
import { useEffect, useState } from "react";
import { describeError, logger } from "@/lib/logger";

type HealthPayload = {
	status: "ok" | "degraded";
	live: boolean;
	config: Record<string, boolean>;
	uptime: number;
	timestamp: string;
};

const isHealthPayload = (value: unknown): value is HealthPayload => {
	if (typeof value !== "object" || value === null) return false;
	const record = value as Record<string, unknown>;
	return (
		typeof record.status === "string" &&
		typeof record.live === "boolean" &&
		typeof record.config === "object" &&
		record.config !== null &&
		typeof record.uptime === "number" &&
		typeof record.timestamp === "string"
	);
};

const formatUptime = (seconds: number): string => {
	const total = Math.max(0, Math.round(seconds));
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);

	if (hours > 0) return `${hours}h ${minutes}m`;
	if (minutes > 0) return `${minutes}m ${total % 60}s`;
	return `${total}s`;
};

const healthVariant = (
	health: HealthPayload | null,
	failed: boolean,
): "default" | "secondary" | "destructive" | "outline" => {
	if (failed) return "destructive";
	if (health?.status === "ok") return "default";
	return "secondary";
};

export const DiagnosticsHealth = () => {
	const [health, setHealth] = useState<HealthPayload | null>(null);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		const controller = new AbortController();
		const load = async () => {
			try {
				const response = await fetch("/api/health", {
					cache: "no-store",
					signal: controller.signal,
				});
				const payload: unknown = await response.json();
				if (!isHealthPayload(payload)) {
					throw new Error("Unexpected health payload");
				}
				setHealth(payload);
			} catch (error) {
				if (controller.signal.aborted) return;
				setFailed(true);
				logger.error("health check failed", { error: describeError(error) });
			}
		};
		void load();
		return () => controller.abort();
	}, []);

	return (
		<div className="mt-4 border-t border-border/60 pt-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div>
					<h3 className="font-medium text-sm">Web health endpoint</h3>
					<p className="text-muted-foreground text-xs">
						GET /api/health reports required environment configuration without
						exposing values.
					</p>
				</div>
				<Badge variant={healthVariant(health, failed)}>
					{failed ? "unreachable" : health ? health.status : "checking"}
				</Badge>
			</div>
			{health ? (
				<>
					<p className="mt-2 text-muted-foreground text-xs">
						Live: {health.live ? "yes" : "no"} · Uptime{" "}
						{formatUptime(health.uptime)} · Checked{" "}
						{new Date(health.timestamp).toLocaleString()}
					</p>
					<div className="mt-2 flex flex-wrap gap-2">
						{Object.entries(health.config).map(([name, configured]) => (
							<span key={name} className="flex items-center gap-1 text-xs">
								<Badge variant={configured ? "secondary" : "destructive"}>
									{name}
								</Badge>
								{configured ? "set" : "missing"}
							</span>
						))}
					</div>
				</>
			) : null}
			{failed ? (
				<p className="mt-2 text-destructive text-xs">
					The health endpoint did not respond with a valid payload.
				</p>
			) : null}
		</div>
	);
};
