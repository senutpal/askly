"use client";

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

const healthLabel = (health: HealthPayload | null, failed: boolean): string => {
	if (failed) return "unreachable";
	if (!health) return "checking";
	return health.status === "ok" ? "operational" : "degraded";
};

const healthTone = (health: HealthPayload | null, failed: boolean): string => {
	if (failed) return "text-error";
	if (!health) return "text-ink-subtle";
	return health.status === "ok" ? "text-success" : "text-warning";
};

const healthDot = (health: HealthPayload | null, failed: boolean): string => {
	if (failed) return "bg-error";
	if (!health) return "bg-ink-tertiary";
	return health.status === "ok" ? "bg-success" : "bg-warning";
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
		<div className="border-t border-hairline px-4 py-3 sm:px-5">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex min-w-0 items-center gap-2">
					<span
						className={`size-1.5 shrink-0 rounded-full ${healthDot(health, failed)}`}
					/>
					<h3 className="text-sm font-medium text-foreground">Web health</h3>
					<span className="truncate font-mono text-xs text-ink-subtle">
						/api/health
					</span>
				</div>
				<span className={`text-xs font-medium ${healthTone(health, failed)}`}>
					{healthLabel(health, failed)}
				</span>
			</div>
			{health ? (
				<>
					<dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs">
						<div className="flex items-baseline gap-1.5">
							<dt className="text-ink-subtle">Live</dt>
							<dd className="tabular-nums text-ink-muted">
								{health.live ? "yes" : "no"}
							</dd>
						</div>
						<div className="flex items-baseline gap-1.5">
							<dt className="text-ink-subtle">Uptime</dt>
							<dd className="tabular-nums text-ink-muted">
								{formatUptime(health.uptime)}
							</dd>
						</div>
						<div className="flex items-baseline gap-1.5">
							<dt className="text-ink-subtle">Checked</dt>
							<dd className="tabular-nums text-ink-muted">
								{new Date(health.timestamp).toLocaleString()}
							</dd>
						</div>
					</dl>
					<ul className="mt-2 flex flex-wrap gap-1.5">
						{Object.entries(health.config).map(([name, configured]) => (
							<li
								key={name}
								className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] ${
									configured
										? "border-hairline bg-surface-2 text-ink-muted"
										: "border-error/30 bg-error/5 text-error"
								}`}
							>
								<span
									className={`size-1 rounded-full ${configured ? "bg-success" : "bg-error"}`}
								/>
								{name}
								<span className={configured ? "text-ink-subtle" : "text-error"}>
									{configured ? "set" : "missing"}
								</span>
							</li>
						))}
					</ul>
				</>
			) : null}
			{failed ? (
				<p className="mt-2 text-xs text-error">
					The health endpoint did not respond with a valid payload.
				</p>
			) : null}
		</div>
	);
};
