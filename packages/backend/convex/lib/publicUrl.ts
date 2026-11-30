import {
	isBlockedIpv4,
	isBlockedIpv6,
	isIpLiteral,
	normalizeHostname,
} from "./ipRanges";

export {
	isBlockedIpv4,
	isBlockedIpv6,
	isIpLiteral,
	normalizeHostname,
} from "./ipRanges";

const ALLOWED_PROTOCOLS = ["http:", "https:"];

const DOH_ENDPOINTS = [
	"https://cloudflare-dns.com/dns-query",
	"https://dns.google/resolve",
] as const;
const DNS_LOOKUP_TIMEOUT_MS = 5_000;

export function assertPublicHttpUrl(rawUrl: string): void {
	let url: URL;
	try {
		url = new URL(rawUrl);
	} catch {
		throw new Error("Invalid URL");
	}

	if (!ALLOWED_PROTOCOLS.includes(url.protocol)) {
		throw new Error("Only HTTP and HTTPS URLs are allowed");
	}

	if (url.username || url.password) {
		throw new Error("URLs containing credentials are not allowed");
	}

	const hostname = normalizeHostname(url.hostname);

	if (
		hostname === "localhost" ||
		hostname.endsWith(".localhost") ||
		hostname === "local" ||
		hostname.endsWith(".local") ||
		hostname === "internal" ||
		hostname.endsWith(".internal")
	) {
		throw new Error("URL host is not allowed");
	}

	if (isBlockedIpv4(hostname) || isBlockedIpv6(hostname)) {
		throw new Error("URL host is not allowed");
	}
}

export async function resolvePublicAddresses(
	hostname: string,
): Promise<string[]> {
	const host = normalizeHostname(hostname);
	if (!host) throw new Error("Invalid URL host");

	if (isIpLiteral(host)) {
		if (isBlockedIpv4(host) || isBlockedIpv6(host)) {
			throw new Error("URL host is not allowed");
		}
		return [host];
	}

	const addresses = await resolveHostAddresses(host);
	if (addresses.length === 0) {
		throw new Error("Could not resolve URL host");
	}

	for (const address of addresses) {
		if (isBlockedIpv4(address) || isBlockedIpv6(address)) {
			throw new Error("URL host resolves to a private address");
		}
	}

	return addresses;
}

export async function assertPublicHostname(hostname: string): Promise<void> {
	await resolvePublicAddresses(hostname);
}

export async function assertPublicRequestUrl(rawUrl: string): Promise<void> {
	assertPublicHttpUrl(rawUrl);
	await assertPublicHostname(new URL(rawUrl).hostname);
}

async function resolveHostAddresses(hostname: string): Promise<string[]> {
	for (const endpoint of DOH_ENDPOINTS) {
		const addresses = await queryDohEndpoint(endpoint, hostname);
		if (addresses.length > 0) return addresses;
	}
	return [];
}

async function queryDohEndpoint(
	endpoint: string,
	hostname: string,
): Promise<string[]> {
	try {
		const [ipv4, ipv6] = await Promise.all([
			queryDoh(endpoint, hostname, "A"),
			queryDoh(endpoint, hostname, "AAAA"),
		]);
		return [...new Set([...ipv4, ...ipv6])];
	} catch {
		return [];
	}
}

async function queryDoh(
	endpoint: string,
	hostname: string,
	type: "A" | "AAAA",
): Promise<string[]> {
	const url = `${endpoint}?name=${encodeURIComponent(hostname)}&type=${type}`;
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), DNS_LOOKUP_TIMEOUT_MS);
	try {
		const response = await fetch(url, {
			headers: { accept: "application/dns-json" },
			signal: controller.signal,
		});
		if (!response.ok) return [];

		const data = (await response.json()) as {
			Answer?: Array<{ type: number; data: string }>;
		};
		return (data.Answer ?? [])
			.filter((answer) => answer.type === 1 || answer.type === 28)
			.map((answer) => answer.data);
	} finally {
		clearTimeout(timeout);
	}
}
