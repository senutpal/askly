import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { contactSessionDocValidator } from "../lib/validators";

export const getOne = internalQuery({
	args: {
		contactSessionId: v.id("contactSessions"),
	},
	returns: v.union(contactSessionDocValidator, v.null()),
	handler: async (ctx, args) => {
		return await ctx.db.get(args.contactSessionId);
	},
});

export const findByOrganizationAndEmail = internalQuery({
	args: {
		organizationId: v.string(),
		email: v.string(),
	},
	returns: v.union(contactSessionDocValidator, v.null()),
	handler: async (ctx, args) => {
		const sessions = await ctx.db
			.query("contactSessions")
			.withIndex("by_organization_id", (q) =>
				q.eq("organizationId", args.organizationId),
			)
			.collect();
		const now = Date.now();
		const matches = sessions.filter(
			(session) => session.email === args.email && session.expiresAt > now,
		);
		if (matches.length === 0) return null;
		return matches.sort((a, b) => b._creationTime - a._creationTime)[0];
	},
});

export const createForChannel = internalMutation({
	args: {
		organizationId: v.string(),
		name: v.string(),
		email: v.string(),
	},
	returns: v.id("contactSessions"),
	handler: async (ctx, args) => {
		const now = Date.now();
		return await ctx.db.insert("contactSessions", {
			name: args.name,
			email: args.email,
			organizationId: args.organizationId,
			expiresAt: now + 24 * 60 * 60 * 1000,
		});
	},
});
