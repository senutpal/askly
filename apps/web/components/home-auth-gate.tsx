"use client";

import { useAuth } from "@clerk/nextjs";
import { AuthLayout, OrgSelectionView } from "@/features/auth";
import { DashboardLayout, OverviewView } from "@/features/dashboard";

export const HomeAuthGate = ({ children }: { children: React.ReactNode }) => {
	const { isLoaded, userId, orgId } = useAuth();

	if (!isLoaded || !userId) {
		return <>{children}</>;
	}

	if (!orgId) {
		return (
			<AuthLayout>
				<OrgSelectionView />
			</AuthLayout>
		);
	}

	return (
		<DashboardLayout>
			<OverviewView />
		</DashboardLayout>
	);
};
