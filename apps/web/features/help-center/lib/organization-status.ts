import { api } from "@workspace/backend/api";
import { fetchQuery } from "convex/nextjs";
import { isValidHelpCenterId } from "../config/paths";

export const fetchOrganizationStatus = async (
	organizationId: string,
): Promise<boolean | null> => {
	if (!isValidHelpCenterId(organizationId)) {
		return false;
	}

	try {
		const result = await fetchQuery(api.public.helpCenter.organizationStatus, {
			organizationId,
		});

		return result.found;
	} catch {
		return null;
	}
};
