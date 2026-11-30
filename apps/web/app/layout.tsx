import { DM_Sans, JetBrains_Mono } from "next/font/google";
import "@workspace/ui/styles/globals.css";
import "../styles/mobile-optimizations.css";
import type { Metadata } from "next";
import {
	POSITIONING_KEYWORDS,
	POSITIONING_STATEMENT,
} from "@workspace/shared/config/positioning";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
	title: "Askly",
	description: POSITIONING_STATEMENT,
	keywords: [...POSITIONING_KEYWORDS],
	openGraph: {
		title: "ASKLY - AI Support Agent for Organizations",
		description: POSITIONING_STATEMENT,
		type: "website",
	},
};

const dmSans = DM_Sans({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--font-sans",
	display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
	subsets: ["latin"],
	variable: "--font-mono",
	display: "swap",
});

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning className="scroll-smooth">
			<body
				className={`${dmSans.variable} ${jetbrainsMono.variable} font-sans antialiased`}
			>
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
