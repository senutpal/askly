import { isLanguageSupported } from "@workspace/shared/config/languages";
import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import { TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocumentIndex } from "@/features/help-center/components/document-index";
import { HelpCenterErrorBoundary } from "@/features/help-center/components/help-center-error-boundary";
import { HelpCenterFrame } from "@/features/help-center/components/help-center-frame";
import { HelpCenterJsonLd } from "@/features/help-center/components/help-center-json-ld";
import { HelpCenterMessage } from "@/features/help-center/components/help-center-message";
import { getHelpCenterCopy } from "@/features/help-center/config/copy";
import { buildHelpCenterMetadata } from "@/features/help-center/config/metadata";
import {
	helpCenterPath,
	isValidHelpCenterId,
} from "@/features/help-center/config/paths";
import { fetchOrganizationStatus } from "@/features/help-center/lib/organization-status";

export const dynamic = "force-dynamic";

export const generateMetadata = async ({
	params,
}: {
	params: Promise<{ locale: string; organizationId: string }>;
}): Promise<Metadata> => {
	const { locale, organizationId } = await params;

	return buildHelpCenterMetadata({
		locale: isLanguageSupported(locale) ? locale : "en",
		organizationId: isValidHelpCenterId(organizationId)
			? organizationId
			: undefined,
		variant: "index",
	});
};

const HelpCenterOrganizationPage = async ({
	params,
}: {
	params: Promise<{ locale: string; organizationId: string }>;
}) => {
	const { locale, organizationId } = await params;

	if (!isLanguageSupported(locale) || !isValidHelpCenterId(organizationId)) {
		notFound();
	}

	const organizationExists = await fetchOrganizationStatus(organizationId);

	if (organizationExists === false) {
		notFound();
	}

	const copy = getHelpCenterCopy(locale);

	return (
		<HelpCenterFrame copy={copy} locale={locale}>
			<HelpCenterJsonLd
				description={copy.articlesDescription}
				locale={locale}
				name={copy.articlesTitle}
				type="CollectionPage"
				url={`${PUBLIC_APP_ORIGIN}${helpCenterPath({
					locale,
					organizationId,
				})}`}
			/>
			<HelpCenterErrorBoundary
				fallback={
					<HelpCenterMessage
						description={copy.loadErrorDescription}
						icon={TriangleAlert}
						title={copy.loadErrorTitle}
					/>
				}
			>
				<DocumentIndex
					copy={copy}
					locale={locale}
					organizationId={organizationId}
				/>
			</HelpCenterErrorBoundary>
		</HelpCenterFrame>
	);
};

export default HelpCenterOrganizationPage;
