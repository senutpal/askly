"use client";

import { useAuth } from "@clerk/nextjs";
import { CircularAssistantDraft } from "./circular-assistant-draft";

export const CircularAssistantView = () => {
	const { orgId } = useAuth();
	const activeOrgId = orgId ?? null;

	return (
		<CircularAssistantDraft key={activeOrgId ?? "no-org"} orgId={activeOrgId} />
	);
};
