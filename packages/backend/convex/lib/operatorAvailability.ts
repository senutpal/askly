import type { QueryCtx } from "../_generated/server";
import {
	OPERATOR_AVAILABILITY_WINDOW_MS,
	type OperatorAvailability,
} from "./operatorPresenceValidators";

export const getOperatorAvailability = async (
	ctx: QueryCtx,
	organizationId: string,
): Promise<OperatorAvailability> => {
	const now = Date.now();
	const presence = await ctx.db
		.query("operatorPresence")
		.withIndex("by_organization_id", (q) =>
			q.eq("organizationId", organizationId),
		)
		.collect();

	let onlineOperators = 0;
	let lastSeenAt: number | null = null;
	let availableLastSeenAt: number | null = null;
	for (const row of presence) {
		if (lastSeenAt === null || row.lastSeenAt > lastSeenAt) {
			lastSeenAt = row.lastSeenAt;
		}
		if (
			row.status === "available" &&
			(availableLastSeenAt === null || row.lastSeenAt > availableLastSeenAt)
		) {
			availableLastSeenAt = row.lastSeenAt;
		}
		if (
			row.status === "available" &&
			now - row.lastSeenAt <= OPERATOR_AVAILABILITY_WINDOW_MS
		) {
			onlineOperators += 1;
		}
	}

	return {
		status: onlineOperators > 0 ? "online" : "away",
		onlineOperators,
		lastSeenAt,
		availableLastSeenAt,
		windowMs: OPERATOR_AVAILABILITY_WINDOW_MS,
	};
};
