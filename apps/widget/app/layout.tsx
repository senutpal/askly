import localFont from "next/font/local";
import "@workspace/ui/styles/globals.css";
import {
	POSITIONING_KEYWORDS,
	POSITIONING_STATEMENT,
} from "@workspace/shared/config/positioning";
import type { Metadata } from "next";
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

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body className={`${dmSans.variable} font-sans antialiased`}>
				<Providers>
					<div className="w-screen h-screen">{children}</div>
				</Providers>
			</body>
		</html>
	);
}
