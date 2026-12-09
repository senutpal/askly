import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { TermsView } from "@/features/legal";

export const metadata: Metadata = {
	title: "Terms of Use | Askly",
	description:
		"The terms that apply to the hosted Askly web app and chat widget, alongside the GPL-3.0 license that covers the source code.",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/terms` },
};

const TermsPage = () => <TermsView />;

export default TermsPage;
