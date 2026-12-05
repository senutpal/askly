import {
	getLanguageDirection,
	isLanguageSupported,
} from "@workspace/shared/config/languages";
import { DEFAULT_LOCALE } from "@/features/i18n/config";

const HelpLocaleLayout = async ({
	children,
	params,
}: Readonly<{
	children: React.ReactNode;
	params: Promise<{ locale: string }>;
}>) => {
	const { locale: requestedLocale } = await params;
	const locale = isLanguageSupported(requestedLocale)
		? requestedLocale
		: DEFAULT_LOCALE;

	return (
		<div lang={locale} dir={getLanguageDirection(locale)}>
			{children}
		</div>
	);
};

export default HelpLocaleLayout;
