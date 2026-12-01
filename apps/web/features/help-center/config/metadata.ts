import { getLanguageCodes } from "@workspace/shared/config/languages";
import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { SupportedLanguage } from "@workspace/shared/types";
import type { Metadata } from "next";
import { getHelpCenterCopy } from "./copy";
import { HELP_CENTER_ROOT, helpCenterPath } from "./paths";

export type HelpCenterPageVariant = "hub" | "index" | "article";

const languageAlternates = ({
	organizationId,
	entryId,
}: {
	organizationId?: string;
	entryId?: string;
}): Record<string, string> => {
	const alternates: Record<string, string> = {};

	for (const code of getLanguageCodes()) {
		alternates[code] = `${PUBLIC_APP_ORIGIN}${helpCenterPath({
			locale: code,
			organizationId,
			entryId,
		})}`;
	}

	alternates["x-default"] = `${PUBLIC_APP_ORIGIN}${helpCenterPath({
		locale: "en",
		organizationId,
		entryId,
	})}`;

	return alternates;
};

const buildOpenGraph = (title: string, description: string, url: string) => ({
	title,
	description,
	url,
	siteName: "Askly",
	type: "website" as const,
});

export const buildRootHelpMetadata = (): Metadata => {
	const copy = getHelpCenterCopy("en");
	const url = `${PUBLIC_APP_ORIGIN}${HELP_CENTER_ROOT}`;
	const title = `${copy.helpCenter} | Askly`;

	return {
		title,
		description: copy.description,
		alternates: {
			canonical: url,
			languages: {
				...languageAlternates({}),
				"x-default": url,
			},
		},
		openGraph: buildOpenGraph(title, copy.description, url),
		robots: { index: true, follow: true },
	};
};

export const buildHelpCenterMetadata = ({
	locale,
	organizationId,
	entryId,
	variant,
}: {
	locale: SupportedLanguage;
	organizationId?: string;
	entryId?: string;
	variant: HelpCenterPageVariant;
}): Metadata => {
	const copy = getHelpCenterCopy(locale);
	const url = `${PUBLIC_APP_ORIGIN}${helpCenterPath({
		locale,
		organizationId,
		entryId,
	})}`;
	const title =
		variant === "index"
			? `${copy.articlesTitle} | Askly`
			: variant === "article"
				? `${copy.readArticle} | Askly`
				: `${copy.helpCenter} | Askly`;

	return {
		title,
		description: copy.description,
		alternates: {
			canonical: url,
			languages: languageAlternates({ organizationId, entryId }),
		},
		openGraph: buildOpenGraph(title, copy.description, url),
		robots: { index: true, follow: true },
	};
};
