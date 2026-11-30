import axios, { type AxiosRequestConfig, type AxiosResponse } from "axios";
import { assertPublicHostname, assertPublicHttpUrl } from "./publicUrl";
import { MAX_REDIRECTS, type RobotsRules } from "./webCrawlerTypes";

export const assertPublicUrl = assertPublicHttpUrl;

export async function fetchPublicUrl(
	url: string,
	options: Omit<AxiosRequestConfig, "maxRedirects" | "validateStatus"> = {},
): Promise<AxiosResponse> {
	let currentUrl = url;

	for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
		assertPublicUrl(currentUrl);
		const parsed = new URL(currentUrl);
		await assertPublicHostname(parsed.hostname);

		const response = await axios.get(currentUrl, {
			...options,
			adapter: "fetch",
			maxRedirects: 0,
			fetchOptions: { redirect: "manual" },
			validateStatus: (status) =>
				(status >= 200 && status < 300) || (status >= 300 && status < 400),
		});

		const location = response.headers?.location;
		if (response.status >= 300 && response.status < 400 && location) {
			try {
				currentUrl = new URL(String(location), currentUrl).href;
			} catch {
				throw new Error("Invalid redirect URL");
			}
			continue;
		}

		return response;
	}

	throw new Error("Too many redirects");
}

export async function fetchRobotsRules(origin: string): Promise<RobotsRules> {
	try {
		const response = await fetchPublicUrl(`${origin}/robots.txt`, {
			timeout: 5000,
			responseType: "text",
			headers: { "User-Agent": "AsklyBot/1.0 (+https://askly.app/bot)" },
		});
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
