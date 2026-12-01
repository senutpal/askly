import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { SupportedLanguage } from "@workspace/shared/types";

export const HelpCenterJsonLd = ({
	locale,
	name,
	description,
	url,
	type,
}: {
	locale: SupportedLanguage;
	name: string;
	description: string;
	url: string;
	type: "CollectionPage" | "WebPage";
}) => {
	const data = {
		"@context": "https://schema.org",
		"@type": type,
		name,
		description,
		url,
		inLanguage: locale,
		isPartOf: {
			"@type": "WebSite",
			name: "Askly",
			url: PUBLIC_APP_ORIGIN,
		},
		publisher: {
			"@type": "Organization",
			name: "Askly",
			url: PUBLIC_APP_ORIGIN,
		},
	};

	return (
		<script
			type="application/ld+json"
			// biome-ignore lint/security/noDangerouslySetInnerHtml: static localized structured data
			dangerouslySetInnerHTML={{
				__html: JSON.stringify(data).replace(/</g, "\\u003c"),
			}}
		/>
	);
};
