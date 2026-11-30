import {
	FaqJsonLd,
	OrganizationJsonLd,
} from "@/components/seo/structured-data";

const PublicLayout = ({ children }: { children: React.ReactNode }) => {
	return (
		<>
			<OrganizationJsonLd />
			<FaqJsonLd />
			{children}
		</>
	);
};

export default PublicLayout;
