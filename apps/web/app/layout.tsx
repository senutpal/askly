import localFont from "next/font/local";
import "@workspace/ui/styles/globals.css";
import "../styles/mobile-optimizations.css";
import {
	POSITIONING_KEYWORDS,
	POSITIONING_STATEMENT,
} from "@workspace/shared/config/positioning";
import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { DocumentLocale } from "@/features/i18n/document-locale";

export const metadata: Metadata = {
	metadataBase: new URL(PUBLIC_APP_ORIGIN),
	title: "Askly",
	description: POSITIONING_STATEMENT,
	keywords: [...POSITIONING_KEYWORDS],
	openGraph: {
		title: "Askly — Grounded AI Support Agent",
		description: POSITIONING_STATEMENT,
		type: "website",
	},
};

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

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html
			lang="en"
			dir="ltr"
			suppressHydrationWarning
			className="scroll-smooth"
		>
			<body
				className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}
			>
				<DocumentLocale />
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
