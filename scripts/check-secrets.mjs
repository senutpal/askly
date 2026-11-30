#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], {
	encoding: "utf8",
}).trim();
const maxBytes = 1024 * 1024;

const patterns = [
	{ name: "openai-key", re: /\bsk-(?!ant-)(?:proj-)?[A-Za-z0-9_-]{20,}\b/g },
	{ name: "anthropic-key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g },
	{ name: "stripe-secret", re: /\b[sr]k_live_[A-Za-z0-9]{10,}\b/g },
	{ name: "stripe-publishable", re: /\bpk_live_[A-Za-z0-9]{10,}\b/g },
	{ name: "google-api-key", re: /\bAIza[A-Za-z0-9_-]{35,}\b/g },
	{
		name: "github-token",
		re: /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{22,})\b/g,
	},
	{ name: "aws-access-key", re: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
	{ name: "slack-token", re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
	{
		name: "private-key",
		re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
	},
	{
		name: "json-web-token",
		re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
	},
	{
		name: "master-key",
		re: /\bMASTER_KEY\s*[:=]\s*["']?(?=[A-Za-z0-9_-]*[0-9_-])[A-Za-z0-9_-]{16,}/g,
	},
];

const allowedPaths = new Set([
	".env.example",
	"packages/backend/convex/.env.example",
]);
const allowedFragments = [
	"your-",
	"your_",
	"example",
	"placeholder",
	"changeme",
	"dummy",
	"sample",
	"xxxx",
	"test-master-key",
	"<",
];

const write = (message) => process.stdout.write(`${message}\n`);
const report = (message) => process.stderr.write(`${message}\n`);

function redact(text) {
	let safe = text;
	for (const { re } of patterns) {
		re.lastIndex = 0;
		safe = safe.replace(re, "[REDACTED]");
	}
	return safe.trim().slice(0, 200);
}

const tracked = execFileSync("git", ["ls-files", "-z"], {
	cwd: root,
	encoding: "utf8",
	maxBuffer: 32 * 1024 * 1024,
})
	.split("\0")
	.filter(Boolean);

const findings = [];
let scanned = 0;

for (const file of tracked) {
	if (allowedPaths.has(file)) {
		continue;
	}

	let content;
	try {
		const path = resolve(root, file);
		const stats = statSync(path);
		if (!stats.isFile() || stats.size > maxBytes) {
			continue;
		}
		content = readFileSync(path, "utf8");
	} catch {
		continue;
	}
	if (content.includes("\0")) {
		continue;
	}

	scanned += 1;
	const lines = content.split("\n");

	for (const { name, re } of patterns) {
		re.lastIndex = 0;
		let match = re.exec(content);
		while (match !== null) {
			const value = match[0].toLowerCase();
			if (!allowedFragments.some((fragment) => value.includes(fragment))) {
				const line = content.slice(0, match.index).split("\n").length;
				findings.push({
					file,
					line,
					name,
					text: lines[line - 1] ?? "",
				});
			}
			match = re.exec(content);
		}
	}
}

if (findings.length > 0) {
	report(`Potential secrets found in ${findings.length} location(s):`);
	for (const finding of findings) {
		report(
			`${finding.file}:${finding.line}: ${finding.name}: ${redact(finding.text)}`,
		);
	}
	process.exit(1);
}

write(`No secrets found in ${scanned} tracked files.`);
