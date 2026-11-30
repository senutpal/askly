import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { Metadata } from "next";
import { CustomizationView } from "@/features/docs/components/views/customization-view";

export const metadata: Metadata = {
	title: "Customization | Askly",
	description: "Customize Askly’s appearance and behavior",
	alternates: { canonical: `${PUBLIC_APP_ORIGIN}/docs/customization` },
};

export default function CustomizationPage() {
	return <CustomizationView />;
}
