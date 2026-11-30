import type { AxiosRequestConfig, AxiosResponse } from "axios";
import { makeFunctionReference } from "convex/server";
import type { ActionCtx } from "../_generated/server";
import { assertPublicHttpUrl } from "./publicUrl";
import type { RobotsRules } from "./webCrawlerTypes";

export const assertPublicUrl = assertPublicHttpUrl;

type SafeFetchOptions = {
	timeout?: number;
	responseType?: "text" | "arraybuffer";
	maxContentLength?: number;
	headers?: Record<string, string>;
};

type SafeFetchResult = {
	status: number;
	headers: Record<string, string>;
	data: string;
	responseType: string;
};

const fetchUrl = makeFunctionReference<
	"action",
	{ url: string; options: SafeFetchOptions },
	SafeFetchResult
>("private:safeFetch:fetchUrl");

function toHeaderRecord(
	headers: AxiosRequestConfig["headers"],
): Record<string, string> {
	const record: Record<string, string> = {};
	for (const [key, value] of Object.entries(headers ?? {})) {
		if (typeof value === "string") {
			record[key] = value;
		} else if (Array.isArray(value)) {
			record[key] = value.join(", ");
		} else if (typeof value === "number") {
			record[key] = String(value);
		}
	}
	return record;
}

function toAxiosResponse(result: SafeFetchResult): AxiosResponse {
	let data: unknown;
	if (result.responseType === "text") {
		data = result.data;
	} else {
		const binary = atob(result.data);
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i++) {
			bytes[i] = binary.charCodeAt(i);
		}
		data = bytes.buffer;
	}

	return {
		data,
		status: result.status,
		statusText: "",
		headers: result.headers,
		config: {},
	} as AxiosResponse;
}

export async function fetchPublicUrl(
	url: string,
	options: Omit<AxiosRequestConfig, "maxRedirects" | "validateStatus"> = {},
	ctx: ActionCtx,
): Promise<AxiosResponse> {
	const result = await ctx.runAction(fetchUrl, {
		url,
		options: {
			timeout:
				typeof options.timeout === "number" ? options.timeout : undefined,
			responseType: options.responseType === "text" ? "text" : "arraybuffer",
			maxContentLength:
				typeof options.maxContentLength === "number"
					? options.maxContentLength
					: undefined,
			headers: toHeaderRecord(options.headers),
		},
	});

	return toAxiosResponse(result);
}

export async function fetchRobotsRules(
	origin: string,
	ctx: ActionCtx,
): Promise<RobotsRules> {
	try {
		const response = await fetchPublicUrl(
			`${origin}/robots.txt`,
			{
				timeout: 5000,
				responseType: "text",
				headers: { "User-Agent": "AsklyBot/1.0 (+https://askly.app/bot)" },
			},
			ctx,
		);
		if (typeof response.data !== "string") {
			return { allow: [], disallow: [] };
		}
		return parseRobots(response.data);
	} catch {
		return { allow: [], disallow: [] };
	}
}

export function parseRobots(text: string): RobotsRules {
	const groups: Array<{
		agents: string[];
		rules: Array<{ allow: boolean; path: string }>;
	}> = [];
	let current: (typeof groups)[number] | null = null;
	let groupHasRules = false;

	for (const rawLine of text.split(/\r?\n/)) {
		const line = (rawLine.split("#")[0] ?? "").trim();

		if (!line) {
			current = null;
			groupHasRules = false;
			continue;
		}

		const separator = line.indexOf(":");
		if (separator === -1) continue;

		const key = line.slice(0, separator).trim().toLowerCase();
		const value = line.slice(separator + 1).trim();

		if (key === "user-agent") {
			if (!current || groupHasRules) {
				current = { agents: [], rules: [] };
				groups.push(current);
				groupHasRules = false;
			}
			current.agents.push(value.toLowerCase());
			continue;
		}

		if (!current) continue;

		if (key === "allow" || key === "disallow") {
			groupHasRules = true;
			if (!value) continue;
			current.rules.push({ allow: key === "allow", path: value });
		}
	}

	const isOurAgent = (agent: string) =>
		agent !== "*" && agent.includes("asklybot");
	const specific = groups.filter((group) =>
		group.agents.some((agent) => isOurAgent(agent)),
	);
	const wildcard = groups.filter((group) => group.agents.includes("*"));
	const active = specific.length > 0 ? specific : wildcard;

	const allow: string[] = [];
	const disallow: string[] = [];
	for (const group of active) {
		for (const rule of group.rules) {
			if (rule.allow) {
				allow.push(rule.path);
			} else {
				disallow.push(rule.path);
			}
		}
	}

	return { allow, disallow };
}

export function isAllowedByRobots(rules: RobotsRules, path: string): boolean {
	let bestMatchLength = -1;
	let allowed = true;

	for (const rule of rules.allow) {
		if (path.startsWith(rule) && rule.length >= bestMatchLength) {
			bestMatchLength = rule.length;
			allowed = true;
		}
	}

	for (const rule of rules.disallow) {
		if (path.startsWith(rule) && rule.length > bestMatchLength) {
			bestMatchLength = rule.length;
			allowed = false;
		}
	}

	return allowed;
}
