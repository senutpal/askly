import { DM_Sans } from "next/font/google";
import "@workspace/ui/styles/globals.css";
import {
	POSITIONING_KEYWORDS,
	POSITIONING_STATEMENT,
} from "@workspace/shared/config/positioning";
import type { Metadata } from "next";
import { Providers } from "@/components/providers";

const dmSans = DM_Sans({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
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
