"use client";

import { TooltipProvider } from "@workspace/ui";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { Provider } from "jotai";
import type * as React from "react";

if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
	throw new Error("NEXT_PUBLIC_CONVEX_URL environment variable is required");
}
const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL);

export function Providers({ children }: { children: React.ReactNode }) {
	return (
		<TooltipProvider delayDuration={350} skipDelayDuration={250}>
			<ConvexProvider client={convex}>
				<Provider>{children}</Provider>
			</ConvexProvider>
		</TooltipProvider>
	);
}
