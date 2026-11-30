"use node";

import http from "node:http";
import https from "node:https";
import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { assertPublicHttpUrl, resolvePublicAddresses } from "../lib/publicUrl";
import { MAX_FILE_SIZE, MAX_REDIRECTS } from "../lib/webCrawlerTypes";

const optionsValidator = v.object({
	timeout: v.optional(v.number()),
	responseType: v.optional(
		v.union(v.literal("text"), v.literal("arraybuffer")),
	),
	maxContentLength: v.optional(v.number()),
	headers: v.optional(v.record(v.string(), v.string())),
});

type FetchOptions = {
	timeout?: number;
	responseType?: "text" | "arraybuffer";
	maxContentLength?: number;
	headers?: Record<string, string>;
};

type PinnedResponse = {
	status: number;
	headers: Record<string, string>;
	bytes: Uint8Array;
};

function requestPinned(
	url: URL,
	address: string,
	options: FetchOptions,
): Promise<PinnedResponse> {
	return new Promise((resolve, reject) => {
		const transport = url.protocol === "https:" ? https : http;
		const request = transport.request(
			url,
			{
				method: "GET",
				lookup: (_hostname, _options, callback) =>
					callback(null, address, address.includes(":") ? 6 : 4),
				servername: url.hostname.replace(/^\[|\]$/g, ""),
				headers: { ...options.headers, Host: url.host },
				timeout: options.timeout ?? 30_000,
			},
			(response) => {
				const chunks: Buffer[] = [];
				let size = 0;
				const limit = options.maxContentLength ?? MAX_FILE_SIZE;

				response.on("data", (chunk: Buffer) => {
					size += chunk.length;
					if (size > limit) {
						response.destroy();
						reject(new Error("Response too large"));
						return;
					}
					chunks.push(chunk);
				});
				response.on("end", () => {
					const headers: Record<string, string> = {};
					for (const [key, value] of Object.entries(response.headers)) {
						if (Array.isArray(value)) {
							headers[key] = value.join(", ");
						} else if (typeof value === "string") {
							headers[key] = value;
						}
					}
					resolve({
						status: response.statusCode ?? 0,
						headers,
						bytes: new Uint8Array(Buffer.concat(chunks)),
					});
				});
				response.on("error", reject);
			},
		);
		request.on("timeout", () =>
			request.destroy(new Error("Request timed out")),
		);
		request.on("error", reject);
		request.end();
	});
}

export const fetchUrl = internalAction({
	args: { url: v.string(), options: optionsValidator },
	returns: v.object({
		status: v.number(),
		headers: v.record(v.string(), v.string()),
		data: v.string(),
		responseType: v.string(),
	}),
	handler: async (_ctx, args) => {
		const responseType = args.options.responseType ?? "arraybuffer";
		let current = new URL(args.url);

		for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
			assertPublicHttpUrl(current.href);
			const addresses = await resolvePublicAddresses(current.hostname);
			const address = addresses[0];
			if (!address) throw new Error("Could not resolve URL host");

			const response = await requestPinned(current, address, args.options);
			const location = response.headers.location;
			if (response.status >= 300 && response.status < 400 && location) {
				current = new URL(location, current);
				continue;
			}

			return {
				status: response.status,
				headers: response.headers,
				data:
					responseType === "text"
						? new TextDecoder().decode(response.bytes)
						: Buffer.from(response.bytes).toString("base64"),
				responseType,
			};
		}

		throw new Error("Too many redirects");
	},
});
