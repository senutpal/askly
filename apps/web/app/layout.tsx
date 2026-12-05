import localFont from "next/font/local";
import "@workspace/ui/styles/globals.css";
import "../styles/mobile-optimizations.css";
import { getLanguageDirection } from "@workspace/shared/config/languages";
import {
	POSITIONING_KEYWORDS,
	POSITIONING_STATEMENT,
} from "@workspace/shared/config/positioning";
import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { DocumentLocale } from "@/features/i18n/document-locale";
import { getDocumentLocale } from "@/features/i18n/server";

export const metadata: Metadata = {
	metadataBase: new URL(PUBLIC_APP_ORIGIN),
	title: "Askly",
	description: POSITIONING_STATEMENT,
	keywords: [...POSITIONING_KEYWORDS],
	openGraph: {
		title: "ASKLY - AI Support Agent for Organizations",
		description: POSITIONING_STATEMENT,
		type: "website",
	},
};

const dmSans = localFont({
	src: "./fonts/dm-sans-latin.woff2",
	variable: "--font-sans",
	display: "swap",
});

const jetbrainsMono = localFont({
	src: "./fonts/jetbrains-mono-latin.woff2",
	variable: "--font-mono",
	display: "swap",
});

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const locale = await getDocumentLocale();
	const direction = getLanguageDirection(locale);

	return (
		<html
			lang={locale}
			dir={direction}
			suppressHydrationWarning
			className="scroll-smooth"
		>
			<body
				className={`${dmSans.variable} ${jetbrainsMono.variable} font-sans antialiased`}
			>
				<DocumentLocale />
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
