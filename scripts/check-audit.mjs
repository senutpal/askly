#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const triagePath = fileURLToPath(
	new URL("../docs/security-audit-triage.md", import.meta.url),
);
const severe = new Set(["critical", "high"]);
const idList = /^GHSA-[0-9a-z-]+(?:,\s*GHSA-[0-9a-z-]+)*$/i;
const idToken = /GHSA-[0-9a-z-]+/gi;
const packageName = /^[a-z@][\w./@-]*$/i;

const documented = new Map();
const malformed = [];

let triage;
try {
	triage = readFileSync(triagePath, "utf8");
} catch (error) {
	console.error(`Audit check could not read ${triagePath}: ${error.message}`);
	process.exit(2);
}

for (const line of triage.split("\n")) {
	if (!line.startsWith("|")) continue;
	const cells = line
		.split("|")
		.slice(1, -1)
		.map((cell) => cell.trim().replace(/^`|`$/g, ""));
	const [name, , ids, cls, chain, reason, remediation] = cells;
	if (!packageName.test(name) || !/^(runtime|build-only)$/.test(cls)) continue;
	if (!idList.test(ids) || !chain || !reason || !remediation) {
		malformed.push(name);
		continue;
	}
	documented.set(name, {
		cls,
		ids: new Set(ids.match(idToken).map((id) => id.toLowerCase())),
		count: 0,
	});
}

if (malformed.length > 0) {
	console.error(
		`Audit check failed: incomplete exception row(s) in docs/security-audit-triage.md: ${malformed.join(", ")}.`,
	);
	console.error(
		"Each row needs advisory IDs, class, chain, reason and remediation.",
	);
	process.exit(2);
}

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

const blocking = [];

for (const advisory of Object.values(report.advisories)) {
	if (!advisory || !severe.has(advisory.severity)) continue;
	const name = advisory.module_name;
	const id = advisory.github_advisory_id ?? String(advisory.id);
	const entry = documented.get(name);
	if (!entry) {
		blocking.push(
			`${name}: undocumented package (${advisory.severity}, ${id}): ${advisory.title ?? "no title"}`,
		);
		continue;
	}
	if (!entry.ids.has(id.toLowerCase())) {
		blocking.push(
			`${name}: advisory ${id} (${advisory.severity}) is not listed in the exception table.`,
		);
		continue;
	}
	entry.count++;
}

for (const [name, entry] of [...documented].sort()) {
	if (entry.count > 0) {
		process.stdout.write(
			`Audit: ${entry.count} critical/high advisory(ies) for ${name} documented as ${entry.cls} in docs/security-audit-triage.md.\n`,
		);
	} else {
		console.error(
			`Audit: stale exception row for ${name}; no current critical/high advisory. Update docs/security-audit-triage.md.`,
		);
	}
}

if (blocking.length > 0) {
	console.error(
		`Audit check failed: ${blocking.length} critical/high advisory(ies) not covered by docs/security-audit-triage.md.`,
	);
	for (const item of blocking.sort()) console.error(`  - ${item}`);
	console.error(
		"Upgrade the package or add a complete exception row to the table before CI can pass.",
	);
	process.exit(1);
}

process.stdout.write(
	`Audit check passed: all critical/high advisories are documented in ${triagePath}.\n`,
);
