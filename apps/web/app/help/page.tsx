import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { HelpCenterFrame } from "@/features/help-center/components/help-center-frame";
import { HelpCenterHub } from "@/features/help-center/components/help-center-hub";
import { HelpCenterJsonLd } from "@/features/help-center/components/help-center-json-ld";
import { getHelpCenterCopy } from "@/features/help-center/config/copy";
import { buildRootHelpMetadata } from "@/features/help-center/config/metadata";
import { HELP_CENTER_ROOT } from "@/features/help-center/config/paths";

export const metadata: Metadata = buildRootHelpMetadata();

export default function HelpCenterPage() {
	const copy = getHelpCenterCopy("en");

	return (
		<HelpCenterFrame copy={copy} locale="en">
			<HelpCenterJsonLd
				description={copy.description}
				locale="en"
				name={copy.helpCenter}
				type="CollectionPage"
				url={`${PUBLIC_APP_ORIGIN}${HELP_CENTER_ROOT}`}
			/>
			<HelpCenterHub copy={copy} locale="en" />
		</HelpCenterFrame>
	);
}
