import { isLanguageSupported } from "@workspace/shared/config/languages";
import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import { TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleReader } from "@/features/help-center/components/article-reader";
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
	params: Promise<{
		locale: string;
		organizationId: string;
		entryId: string;
	}>;
}): Promise<Metadata> => {
	const { locale, organizationId, entryId } = await params;

	return buildHelpCenterMetadata({
		locale: isLanguageSupported(locale) ? locale : "en",
		organizationId: isValidHelpCenterId(organizationId)
			? organizationId
			: undefined,
		entryId: isValidHelpCenterId(entryId) ? entryId : undefined,
		variant: "article",
	});
};

const HelpCenterArticlePage = async ({
	params,
}: {
	params: Promise<{
		locale: string;
		organizationId: string;
		entryId: string;
	}>;
}) => {
	const { locale, organizationId, entryId } = await params;

	if (
		!isLanguageSupported(locale) ||
		!isValidHelpCenterId(organizationId) ||
		!isValidHelpCenterId(entryId)
	) {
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
				description={copy.description}
				locale={locale}
				name={copy.readArticle}
				type="WebPage"
				url={`${PUBLIC_APP_ORIGIN}${helpCenterPath({
					locale,
					organizationId,
					entryId,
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
				<ArticleReader
					copy={copy}
					entryId={entryId}
					locale={locale}
					organizationId={organizationId}
				/>
			</HelpCenterErrorBoundary>
		</HelpCenterFrame>
	);
};

export default HelpCenterArticlePage;
