"use node";
import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const VERSIONED_KEY = /^v(\d+):(.+)$/s;
const LEGACY_VERSION = "v0";

type MasterKey = {
	version: string;
	derived: Buffer;
};

let cachedKeyring: MasterKey[] | undefined;

function derive(secret: string): Buffer {
	return crypto.createHash("sha256").update(secret).digest();
}

function makeKey(version: string, secret: string): MasterKey {
	return { version, derived: derive(secret) };
}

function parseVersionedKey(entry: string): MasterKey {
	const match = VERSIONED_KEY.exec(entry);
	const version = match?.[1];
	const secret = match?.[2];
	if (!version || !secret) {
		throw new Error(
			"MASTER_KEY entries must use the v<number>:<secret> format",
		);
	}
	return makeKey(`v${version}`, secret);
}

function loadKeyring(): MasterKey[] {
	const raw = process.env.MASTER_KEY;
	if (!raw || !raw.trim()) {
		throw new Error("MASTER_KEY environment variable is required");
	}
	const parts = raw.split(",").map((part) => part.trim());
	if (parts.every((part) => VERSIONED_KEY.test(part))) {
		const keys = parts.map(parseVersionedKey);
		const versions = new Set(keys.map((key) => key.version));
		if (versions.size !== keys.length) {
			throw new Error("MASTER_KEY contains duplicate key versions");
		}
		return keys;
	}
	return [makeKey(LEGACY_VERSION, raw)];
}

function getKeyring(): MasterKey[] {
	cachedKeyring ??= loadKeyring();
	return cachedKeyring;
}

function keysForDecryption(version?: string): MasterKey[] {
	const keys = getKeyring();
	if (version === undefined || version === LEGACY_VERSION) return keys;
	const match = keys.find((key) => key.version === version);
	if (!match) {
		throw new Error(`MASTER_KEY version ${version} is not configured`);
	}
	return [match];
}

export function encrypt(text: string) {
	const active = getKeyring()[0];
	if (!active) {
		throw new Error("MASTER_KEY keyring is empty");
	}
	const iv = crypto.randomBytes(IV_LENGTH);
	const cipher = crypto.createCipheriv(ALGORITHM, active.derived, iv);
	let content = cipher.update(text, "utf8", "hex");
	content += cipher.final("hex");
	return {
		iv: iv.toString("hex"),
		content,
		authTag: cipher.getAuthTag().toString("hex"),
		keyVersion: active.version,
	};
}

export function decrypt(
	iv: string,
	content: string,
	authTag: string,
	keyVersion?: string,
) {
	const ivBuffer = Buffer.from(iv, "hex");
	const authTagBuffer = Buffer.from(authTag, "hex");
	let lastError: unknown;
	for (const key of keysForDecryption(keyVersion)) {
		try {
			const decipher = crypto.createDecipheriv(
				ALGORITHM,
				key.derived,
				ivBuffer,
			);
			decipher.setAuthTag(authTagBuffer);
			let decrypted = decipher.update(content, "hex", "utf8");
			decrypted += decipher.final("utf8");
			return decrypted;
		} catch (error) {
			lastError = error;
		}
	}
	throw lastError ?? new Error("MASTER_KEY keyring is empty");
}
