#!/usr/bin/env node
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "./lib/args.mjs";
import { goldenFiles } from "./lib/golden.mjs";
import { loadConfig, loadGoldenSets } from "./lib/load.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const usage = "Usage: gate [--config <file>] [--golden-dir <dir>]\n";

let args;
try {
	args = parseArgs(process.argv.slice(2), ["config", "golden-dir"]);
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
	process.exit(1);
}

const dir = args["golden-dir"]
	? resolve(args["golden-dir"])
	: resolve(root, config.goldenDir);
const sets = loadGoldenSets(goldenFiles(dir, issues), config, issues);
if (issues.length > 0) {
	for (const issue of issues) console.error(issue);
	process.exit(1);
}

const count = sets.reduce((total, set) => total + set.cases.length, 0);
process.stdout.write(
	`Eval gate passed: ${sets.length} golden set(s), ${count} case(s); static validation only.\n`,
);
