#!/usr/bin/env node
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "./lib/args.mjs";
import { goldenFiles } from "./lib/golden.mjs";
import { readJson } from "./lib/json.mjs";
import { loadConfig, loadGoldenSets } from "./lib/load.mjs";
import { render } from "./lib/report.mjs";
import { evaluateCase, missingCase } from "./lib/signals.mjs";
import { validateRun } from "./lib/validate.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const usage =
	"Usage: askly-eval [--config <file>] [--golden <file>] [--golden-dir <dir>] [--run <file>]\n";

let args;
try {
	args = parseArgs(process.argv.slice(2), [
		"config",
		"golden",
		"golden-dir",
		"run",
	]);
} catch (error) {
	console.error(error.message);
	console.error(usage);
	process.exit(2);
}
if (args.help) {
	process.stdout.write(usage);
	process.exit(0);
}

const issues = [];
const configFile = args.config
	? resolve(args.config)
	: resolve(root, "evals/config.json");
const config = loadConfig(configFile, issues);
if (!config || issues.length > 0) {
	for (const issue of issues) console.error(issue);
	process.exit(2);
}

const dir = args["golden-dir"]
	? resolve(args["golden-dir"])
	: resolve(root, config.goldenDir);
const files = args.golden ? [resolve(args.golden)] : goldenFiles(dir, issues);
const sets = loadGoldenSets(files, config, issues);
if (issues.length > 0) {
	for (const issue of issues) console.error(issue);
	process.exit(2);
}

const runFile = args.run
	? resolve(args.run)
	: resolve(root, "evals/sample-run.json");
let run;
try {
	run = readJson(runFile, "eval run");
} catch (error) {
	console.error(error.message);
	process.exit(2);
}
const runIssues = [];
validateRun(run, runIssues, "run");
if (runIssues.length > 0) {
	for (const issue of runIssues) console.error(issue);
	process.exit(2);
}

const observed = new Map(run.cases.map((entry) => [entry.id, entry]));
const goldenIds = new Set(
	sets.flatMap((set) => set.cases.map((entry) => entry.id)),
);
const results = [];
for (const set of sets) {
	for (const entry of set.cases) {
		const answer = observed.get(entry.id);
		results.push(
			answer
				? evaluateCase(entry, answer, config, set.language)
				: missingCase(entry.id, set.language),
		);
	}
}
const warnings = [...observed.keys()]
	.filter((id) => !goldenIds.has(id))
	.map((id) => `unmatched run case "${id}"`);

process.stdout.write(render(results, warnings));
process.exitCode = results.every((result) => result.ok) ? 0 : 1;
