import localFont from "next/font/local";
import "@workspace/ui/styles/globals.css";
import {
	POSITIONING_KEYWORDS,
	POSITIONING_STATEMENT,
} from "@workspace/shared/config/positioning";
import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";

const dmSans = localFont({
	src: "./fonts/dm-sans-latin.woff2",
	variable: "--font-sans",
	display: "swap",
});

export const metadata: Metadata = {
	title: "Askly-Widget",
	description: POSITIONING_STATEMENT,
	keywords: [...POSITIONING_KEYWORDS],
	openGraph: {
		title: "ASKLY - AI Support Agent for Organizations",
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
			<body className={`${dmSans.variable} font-sans antialiased`}>
				<Providers>
					<div className="w-screen h-dvh">{children}</div>
				</Providers>
			</body>
		</html>
	);
}
