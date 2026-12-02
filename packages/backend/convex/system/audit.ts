import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { ActionCtx, MutationCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { type AuditEvent, auditEventFields } from "../lib/audit";

const insertEvent = async (db: MutationCtx["db"], event: AuditEvent) => {
	await db.insert("auditEvents", {
		organizationId: event.organizationId,
		action: event.action,
		actor: event.actor,
		...(event.target === undefined ? {} : { target: event.target }),
		...(event.before === undefined ? {} : { before: event.before }),
		...(event.after === undefined ? {} : { after: event.after }),
		...(event.metadata === undefined ? {} : { metadata: event.metadata }),
	});
};

export const record = async (
	ctx: MutationCtx | ActionCtx,
	event: AuditEvent,
) => {
	if ("db" in ctx) {
		await insertEvent(ctx.db, event);
		return;
	}

	await ctx.runMutation(internal.system.audit.write, event);
};

export const write = internalMutation({
	args: { ...auditEventFields },
	returns: v.null(),
	handler: async (ctx, args) => {
		await insertEvent(ctx.db, args);
		return null;
	},
});
