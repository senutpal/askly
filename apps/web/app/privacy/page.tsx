import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { PrivacyView } from "@/features/legal";

export const metadata: Metadata = {
	title: "Privacy Notice | Askly",
	description:
		"What the Askly web app and chat widget store, how long it is kept, and how to export or delete it.",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/privacy` },
};

const PrivacyPage = () => <PrivacyView />;

export default PrivacyPage;
