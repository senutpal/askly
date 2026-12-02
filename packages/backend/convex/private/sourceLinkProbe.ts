"use node";

import http from "node:http";
import https from "node:https";
import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { assertPublicHttpUrl, resolvePublicAddresses } from "../lib/publicUrl";

export const SOURCE_LINK_PROBE_TIMEOUT_MS = 8_000;
export const SOURCE_LINK_PROBE_USER_AGENT =
	"AsklyBot/1.0 (+https://askly.app/bot)";

function probePinned(
	url: URL,
	address: string,
	timeoutMs: number,
	method: "HEAD" | "GET",
): Promise<number> {
	return new Promise((resolve, reject) => {
		const transport = url.protocol === "https:" ? https : http;
		const request = transport.request(
			url,
			{
				method,
				lookup: (_hostname, _options, callback) =>
					callback(null, address, address.includes(":") ? 6 : 4),
				servername: url.hostname.replace(/^\[|\]$/g, ""),
				headers: {
					Host: url.host,
					"User-Agent": SOURCE_LINK_PROBE_USER_AGENT,
					accept: "*/*",
				},
				timeout: timeoutMs,
			},
			(response) => {
				const status = response.statusCode ?? 0;
				response.resume();
				resolve(status);
			},
		);
		request.on("timeout", () =>
			request.destroy(new Error("Request timed out")),
		);
		request.on("error", reject);
		request.end();
	});
}

export const probe = internalAction({
	args: { url: v.string() },
	returns: v.object({
		status: v.optional(v.number()),
		error: v.optional(v.string()),
	}),
	handler: async (_ctx, args) => {
		try {
			assertPublicHttpUrl(args.url);
			const url = new URL(args.url);
			const addresses = await resolvePublicAddresses(url.hostname);
			const address = addresses[0];
			if (!address) throw new Error("Could not resolve URL host");

			let status = await probePinned(
				url,
				address,
				SOURCE_LINK_PROBE_TIMEOUT_MS,
				"HEAD",
			);
			if (status === 405 || status === 501) {
				status = await probePinned(
					url,
					address,
					SOURCE_LINK_PROBE_TIMEOUT_MS,
					"GET",
				);
			}
			return { status };
		} catch (cause) {
			return { error: cause instanceof Error ? cause.message : String(cause) };
		}
	},
});
