#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const exceptions = new Set(["basic-ftp", "handlebars", "undici"]);
const severe = new Set(["critical", "high"]);

const audit = spawnSync("pnpm", ["audit", "--json"], {
	encoding: "utf8",
	maxBuffer: 64 * 1024 * 1024,
});

if (audit.error) {
	console.error(`Audit check could not run pnpm audit: ${audit.error.message}`);
	process.exit(2);
}

let report;
try {
	report = JSON.parse(audit.stdout);
} catch (error) {
	console.error(
		`Audit check could not parse pnpm audit --json: ${error.message}`,
	);
	console.error("Treat an unreadable audit report as a failure.");
	process.exit(2);
}

if (
	!report ||
	typeof report !== "object" ||
	!report.advisories ||
	typeof report.advisories !== "object"
) {
	console.error(
		"Audit check could not find an advisories object in the report.",
	);
	process.exit(2);
}

const allowed = new Map();
const blocking = [];

for (const advisory of Object.values(report.advisories)) {
	if (!advisory || !severe.has(advisory.severity)) continue;
	const name = advisory.module_name;
	if (exceptions.has(name)) {
		allowed.set(name, (allowed.get(name) ?? 0) + 1);
		continue;
	}
	blocking.push(
		`${name} (${advisory.severity}, ${advisory.github_advisory_id ?? advisory.id}): ${advisory.title ?? "no title"}`,
	);
}

for (const [name, count] of [...allowed].sort()) {
	process.stdout.write(
		`Audit: ${count} critical/high advisory(ies) for ${name} allowed (documented in docs/security-audit-triage.md).\n`,
	);
}

if (blocking.length > 0) {
	console.error(
		`Audit check failed: ${blocking.length} critical/high advisory(ies) outside the documented exception list.`,
	);
	for (const item of blocking.sort()) console.error(`  - ${item}`);
	console.error(
		"Triage and document them in docs/security-audit-triage.md before CI can pass.",
	);
	process.exit(1);
}

process.stdout.write(
	"Audit check passed: no unexpected critical/high advisories.\n",
);
