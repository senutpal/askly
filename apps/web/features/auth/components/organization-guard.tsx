"use client";

import { useOrganization } from "@clerk/nextjs";
import { Loader2Icon } from "lucide-react";
import { AuthLayout } from "@/features/auth/components/layouts/auth-layout";
import { OrgSelectionView } from "@/features/auth/components/views/org-selection-view";

export const OrganizationGuard = ({
	children,
}: {
	children: React.ReactNode;
}) => {
	const { organization, isLoaded } = useOrganization();

	if (!isLoaded) {
		return (
			<AuthLayout>
				<output className="flex items-center gap-2 text-sm text-ink-subtle">
					<Loader2Icon className="size-4 animate-spin" />
					Loading workspace...
				</output>
			</AuthLayout>
		);
	}

	if (!organization) {
		return (
			<AuthLayout>
				<OrgSelectionView />
			</AuthLayout>
		);
	}

	return <AuthLayout>{children}</AuthLayout>;
};
