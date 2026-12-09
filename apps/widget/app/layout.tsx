import localFont from "next/font/local";
import "@workspace/ui/styles/globals.css";
import {
	POSITIONING_KEYWORDS,
	POSITIONING_STATEMENT,
} from "@workspace/shared/config/positioning";
import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";

const inter = localFont({
	src: "./fonts/inter-latin-variable.woff2",
	variable: "--font-sans",
	display: "swap",
	weight: "100 900",
});

const jetbrainsMono = localFont({
	src: "./fonts/jetbrains-mono-latin.woff2",
	variable: "--font-mono",
	display: "swap",
});

export const metadata: Metadata = {
	title: "Askly Widget",
	description: POSITIONING_STATEMENT,
	keywords: [...POSITIONING_KEYWORDS],
	openGraph: {
		title: "Askly — Grounded AI Support Agent",
		description: POSITIONING_STATEMENT,
		type: "website",
	},
};

export const viewport: Viewport = {
	width: "device-width",
	initialScale: 1,
	viewportFit: "cover",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body
				className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}
			>
				<Providers>
					<div className="h-dvh w-screen">{children}</div>
				</Providers>
			</body>
		</html>
	);
}
