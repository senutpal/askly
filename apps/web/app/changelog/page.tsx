import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { ChangelogView } from "@/features/legal";

export const metadata: Metadata = {
	title: "Changelog | Askly",
	description:
		"Notable changes to Askly, rendered from the repository's CHANGELOG.md.",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/changelog` },
};

const ChangelogPage = () => <ChangelogView />;

export default ChangelogPage;
