import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const isConfigured = (name: string): boolean => Boolean(process.env[name]);

export function GET() {
	const config = {
		convexUrl: isConfigured("NEXT_PUBLIC_CONVEX_URL"),
		clerkPublishableKey: isConfigured("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"),
		clerkSecretKey: isConfigured("CLERK_SECRET_KEY"),
	};
	const ready = Object.values(config).every(Boolean);

	if (!ready) {
		logger.warn("health check degraded", config);
	}

	return NextResponse.json(
		{
			status: ready ? "ok" : "degraded",
			live: true,
			config,
			uptime: process.uptime(),
			timestamp: new Date().toISOString(),
		},
		{
			status: ready ? 200 : 503,
			headers: { "Cache-Control": "no-store" },
		},
	);
}
