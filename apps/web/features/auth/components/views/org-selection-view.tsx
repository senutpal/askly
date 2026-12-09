import { OrganizationList } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";

export const OrgSelectionView = () => {
	return (
		<div className="flex w-full max-w-md flex-col items-center gap-6">
			<header className="flex items-center justify-center">
				<Link
					aria-label="Askly home"
					className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
					href="/"
				>
					<Image alt="" height={28} src="/logo.svg" width={28} />
					<span className="text-lg font-semibold tracking-tight">Askly</span>
				</Link>
			</header>
			<OrganizationList
				afterCreateOrganizationUrl="/"
				afterSelectOrganizationUrl="/"
				hidePersonal
				skipInvitationScreen
				appearance={{
					elements: {
						rootBox: "w-full",
						cardBox: "w-full shadow-none",
						card: "w-full rounded-lg border border-hairline bg-surface-1 shadow-2xs",
						headerTitle: "text-foreground",
						headerSubtitle: "text-ink-subtle",
					},
				}}
			/>
		</div>
	);
};
