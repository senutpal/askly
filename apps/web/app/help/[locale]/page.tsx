import {
	getLanguageCodes,
	isLanguageSupported,
} from "@workspace/shared/config/languages";
import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HelpCenterFrame } from "@/features/help-center/components/help-center-frame";
import { HelpCenterHub } from "@/features/help-center/components/help-center-hub";
import { HelpCenterJsonLd } from "@/features/help-center/components/help-center-json-ld";
import { getHelpCenterCopy } from "@/features/help-center/config/copy";
import { buildHelpCenterMetadata } from "@/features/help-center/config/metadata";
import { helpCenterPath } from "@/features/help-center/config/paths";

export const generateStaticParams = () =>
	getLanguageCodes().map((locale) => ({ locale }));

export const generateMetadata = async ({
	params,
}: {
	params: Promise<{ locale: string }>;
}): Promise<Metadata> => {
	const { locale } = await params;

	if (!isLanguageSupported(locale)) {
		return buildHelpCenterMetadata({ locale: "en", variant: "hub" });
	}

	return buildHelpCenterMetadata({ locale, variant: "hub" });
};

const HelpCenterLocalePage = async ({
	params,
}: {
	params: Promise<{ locale: string }>;
}) => {
	const { locale } = await params;

	if (!isLanguageSupported(locale)) {
		notFound();
	}

	const copy = getHelpCenterCopy(locale);

	return (
		<HelpCenterFrame copy={copy} locale={locale}>
			<HelpCenterJsonLd
				description={copy.description}
				locale={locale}
				name={copy.helpCenter}
				type="CollectionPage"
				url={`${PUBLIC_APP_ORIGIN}${helpCenterPath({ locale })}`}
			/>
			<HelpCenterHub copy={copy} locale={locale} />
		</HelpCenterFrame>
	);
};

export default HelpCenterLocalePage;
