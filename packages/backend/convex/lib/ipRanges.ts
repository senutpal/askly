export function normalizeHostname(hostname: string): string {
	return hostname
		.toLowerCase()
		.replace(/^\[|\]$/g, "")
		.replace(/\.$/, "");
}

function parseIpv4Literal(ip: string): number[] | null {
	const parts = ip.split(".");
	if (parts.length !== 4) return null;

	const octets: number[] = [];
	for (const part of parts) {
		let value: number;
		if (/^0x[0-9a-f]+$/i.test(part)) {
			value = Number.parseInt(part.slice(2), 16);
		} else if (/^0[0-7]+$/.test(part)) {
			value = Number.parseInt(part.slice(1), 8);
		} else if (/^[0-9]+$/.test(part)) {
			value = Number.parseInt(part, 10);
		} else {
			return null;
		}
		if (!Number.isInteger(value) || value < 0 || value > 255) return null;
		octets.push(value);
	}
	return octets;
}

export function isIpLiteral(hostname: string): boolean {
	const host = normalizeHostname(hostname);
	return host.includes(":") || parseIpv4Literal(host) !== null;
}

export function isBlockedIpv4(ip: string): boolean {
	const octets = parseIpv4Literal(ip);
	if (!octets) return false;

	const [a = 0, b = 0, c = 0] = octets;
	return (
		a === 0 ||
		a === 10 ||
		(a === 100 && b >= 64 && b <= 127) ||
		a === 127 ||
		(a === 169 && b === 254) ||
		(a === 172 && b >= 16 && b <= 31) ||
		(a === 192 && b === 0) ||
		(a === 192 && b === 168) ||
		(a === 192 && b === 88 && c === 99) ||
		(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
		(a === 203 && b === 0 && c === 113) ||
		a >= 224
	);
}

function parseIpv6(ip: string): number[] | null {
	const raw = ip.split("%")[0] ?? "";
	if (!raw.includes(":")) return null;

	const halves = raw.split("::");
	if (halves.length > 2) return null;

	const parseGroups = (part: string): number[] | null => {
		if (!part) return [];
		const groups: number[] = [];
		for (const piece of part.split(":")) {
			if (piece.includes(".")) {
				const octets = parseIpv4Literal(piece);
				if (!octets) return null;
				const [o1 = 0, o2 = 0, o3 = 0, o4 = 0] = octets;
				groups.push((o1 << 8) | o2, (o3 << 8) | o4);
			} else {
				if (!/^[0-9a-f]{1,4}$/i.test(piece)) return null;
				groups.push(Number.parseInt(piece, 16));
			}
		}
		return groups;
	};

	const left = parseGroups(halves[0] ?? "");
	const right = halves.length === 2 ? parseGroups(halves[1] ?? "") : [];
	if (!left || !right) return null;

	const missing = 8 - left.length - right.length;
	if (halves.length === 2 ? missing < 1 : missing !== 0) return null;

	return [...left, ...Array<number>(missing).fill(0), ...right];
}

export function isBlockedIpv6(ip: string): boolean {
	const groups = parseIpv6(ip);
	if (!groups) return false;

	const [first = 0, second = 0, third = 0] = groups;
	if (groups.every((g) => g === 0)) return true;
	if (groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1) return true;

	if ((first & 0xfe00) === 0xfc00) return true;
	if ((first & 0xffc0) === 0xfe80) return true;
	if ((first & 0xff00) === 0xff00) return true;

	if (first === 0x2002) return true;
	if (first === 0x2001 && second === 0x0000) return true;
	if (first === 0x2001 && second === 0x0db8) return true;
	if (first === 0x0064 && second === 0xff9b) return true;
	if (first === 0x0100 && second === 0 && third === 0 && groups[3] === 0)
		return true;

	const mapped =
		groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff;
	const compatible =
		groups.slice(0, 6).every((g) => g === 0) &&
		(groups[6] !== 0 || groups[7] !== 0);
	if (mapped || compatible) {
		const g6 = groups[6] ?? 0;
		const g7 = groups[7] ?? 0;
		const v4 = [g6 >> 8, g6 & 0xff, g7 >> 8, g7 & 0xff].join(".");
		return isBlockedIpv4(v4);
	}

	return false;
}
