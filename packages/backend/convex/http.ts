import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { verifyMetaSubscription } from "./lib/metaWebhook";

const http = httpRouter();

http.route({
	path: "/whatsapp/webhook",
	method: "GET",
	handler: httpAction((_ctx, req) =>
		Promise.resolve(
			verifyMetaSubscription(process.env.WHATSAPP_VERIFY_TOKEN, req),
		),
	),
});

http.route({
	path: "/whatsapp/webhook",
	method: "POST",
	handler: httpAction(async (ctx, req) => {
		let body: unknown;
		try {
			body = await req.json();
		} catch {
			return new Response("Bad Request", { status: 400 });
		}

		const entries = Array.isArray((body as { entry?: unknown })?.entry)
			? (body as { entry: unknown[] }).entry
			: [];

		for (const entry of entries) {
			const changes = Array.isArray((entry as { changes?: unknown })?.changes)
				? (entry as { changes: unknown[] }).changes
				: [];
			for (const change of changes) {
				const value = (change as { value?: Record<string, unknown> })?.value;
				if (!value) continue;
				const phoneNumberId = String(
					(value.metadata as { phone_number_id?: unknown })?.phone_number_id ??
						"",
				);
				if (!phoneNumberId) continue;

				const contacts = Array.isArray(value.contacts)
					? (value.contacts as Array<{
							wa_id?: string;
							profile?: { name?: string };
						}>)
					: [];
				const messages = Array.isArray(value.messages)
					? (value.messages as Array<Record<string, unknown>>)
					: [];

				for (const message of messages) {
					if (message.type !== "text") continue;
					const textBody = (message.text as { body?: unknown })?.body;
					if (typeof textBody !== "string" || !textBody.trim()) continue;
					const from = String(message.from ?? "");
					const messageId = String(message.id ?? "");
					if (!from || !messageId) continue;

					const profileName = contacts.find((contact) => contact.wa_id === from)
						?.profile?.name;

					await ctx.scheduler.runAfter(
						0,
						internal.system.whatsapp.processInbound,
						{
							phoneNumberId,
							from,
							text: textBody,
							messageId,
							...(profileName ? { profileName } : {}),
						},
					);
				}
			}
		}

		return new Response("OK", { status: 200 });
	}),
});

http.route({
	path: "/instagram/webhook",
	method: "GET",
	handler: httpAction((_ctx, req) =>
		Promise.resolve(
			verifyMetaSubscription(process.env.INSTAGRAM_VERIFY_TOKEN, req),
		),
	),
});

http.route({
	path: "/instagram/webhook",
	method: "POST",
	handler: httpAction(async (ctx, req) => {
		let body: unknown;
		try {
			body = await req.json();
		} catch {
			return new Response("Bad Request", { status: 400 });
		}

		const entries = Array.isArray((body as { entry?: unknown })?.entry)
			? (body as { entry: unknown[] }).entry
			: [];

		for (const entry of entries) {
			const messaging = Array.isArray(
				(entry as { messaging?: unknown })?.messaging,
			)
				? (entry as { messaging: unknown[] }).messaging
				: [];

			for (const event of messaging) {
				const message = (event as { message?: Record<string, unknown> })
					?.message;
				if (!message) continue;
				if (message.is_echo === true) continue;
				const text = message.text;
				if (typeof text !== "string" || !text.trim()) continue;
				const from = String(
					(event as { sender?: { id?: unknown } })?.sender?.id ?? "",
				);
				const messageId = String(message.mid ?? "");
				if (!from || !messageId) continue;
				const accountId = String(
					(event as { recipient?: { id?: unknown } })?.recipient?.id ??
						(entry as { id?: unknown })?.id ??
						"",
				);
				if (!accountId) continue;

				await ctx.scheduler.runAfter(
					0,
					internal.system.instagram.processInbound,
					{ accountId, from, text, messageId },
				);
			}
		}

		return new Response("OK", { status: 200 });
	}),
});

export default http;
