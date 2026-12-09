"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { Toaster, TooltipProvider } from "@workspace/ui";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexQueryCacheProvider } from "convex-helpers/react/cache/provider";
import { ThemeProvider, useTheme } from "next-themes";
import * as React from "react";

if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
	throw new Error("NEXT_PUBLIC_CONVEX_URL environment variable is required");
}

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL);

function ThemeSyncWrapper({ children }: { children: React.ReactNode }) {
	const { resolvedTheme } = useTheme();

	const appearance = React.useMemo(
		() => ({
			baseTheme: resolvedTheme === "dark" ? dark : undefined,
			variables: {
				colorPrimary: "#5e6ad2",
			},
		}),
		[resolvedTheme],
	);

	return (
		<TooltipProvider delayDuration={350} skipDelayDuration={250}>
			<Toaster />
			<ClerkProvider appearance={appearance}>
				<ConvexProviderWithClerk useAuth={useAuth} client={convex}>
					<ConvexQueryCacheProvider expiration={300000} maxIdleEntries={64}>
						{children}
					</ConvexQueryCacheProvider>
				</ConvexProviderWithClerk>
			</ClerkProvider>
		</TooltipProvider>
	);
}

export function Providers({ children }: { children: React.ReactNode }) {
	return (
		<ThemeProvider
			attribute="data-theme"
			defaultTheme="system"
			enableSystem
			disableTransitionOnChange
		>
			<ThemeSyncWrapper>{children}</ThemeSyncWrapper>
		</ThemeProvider>
	);
}
