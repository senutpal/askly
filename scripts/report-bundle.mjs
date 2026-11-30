#!/usr/bin/env node
import { readFileSync } from "node:fs";

const sharedBudget = 120;
const exactBudgets = {
	"/": 550,
	"/conversations": 150,
	"/conversations/[conversationId]": 450,
	"/customization": 400,
	"/files": 450,
	"/integrations": 400,
	"/org-selection/[[...org-selection]]": 200,
	"/plugins/ai": 350,
	"/plugins/gemini": 150,
	"/plugins/vapi": 400,
};
const nearRatio = 0.9;
const ansi = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");
const tagged = /^([\w-]+):build:\s?(.*)$/;
const row = /^[┌├└]\s+\S+\s+(\S+)\s+([\d.]+\s+(?:kB|B))\s+([\d.]+\s+kB)\s*$/;
const sharedRow = /First Load JS shared by all\s+([\d.]+\s+kB)\s*$/;

function toKb(text) {
	const value = Number.parseFloat(text);
	return /kB/.test(text) ? value : value / 1000;
}

const lightRoutes = new Set([
	"/_not-found",
	"/api/health",
	"/robots.txt",
	"/sitemap.xml",
]);

function budgetFor(app, route) {
	if (app === "widget") return route === "/" ? 450 : 150;
	if (lightRoutes.has(route)) return 150;
	if (route.startsWith("/docs")) return 400;
	return exactBudgets[route] ?? 450;
}

function status(value, budget) {
	if (value > budget) return "OVER";
	if (value >= budget * nearRatio) return "NEAR";
	return "ok";
}

function parse(log) {
	const routes = [];
	const shared = [];
	let app = null;
	let collecting = false;
	for (const raw of log.split("\n")) {
		const line = raw.replace(ansi, "");
		const match = tagged.exec(line);
		const source = match ? match[2] : line;
		if (match) app = match[1];
		if (source.includes("Route (app)")) {
			collecting = true;
			continue;
		}
		if (!collecting) continue;
		const sharedMatch = sharedRow.exec(source);
		if (sharedMatch) {
			shared.push({ app, firstLoad: toKb(sharedMatch[1]) });
			continue;
		}
		if (source.trim() === "") {
			collecting = false;
			continue;
		}
		const routeMatch = row.exec(source);
		if (routeMatch && app) {
			routes.push({
				app,
				route: routeMatch[1],
				size: toKb(routeMatch[2]),
				firstLoad: toKb(routeMatch[3]),
			});
		}
	}
	return { routes, shared };
}

function fmt(value) {
	return `${value.toFixed(value < 10 ? 2 : 1)} kB`;
}

const file = process.argv[2];
const log = readFileSync(file ?? 0, "utf8");
const { routes, shared } = parse(log);
if (routes.length === 0) {
	process.stderr.write("No Next.js route table found in the build log.\n");
	process.exit(2);
}

const lines = [];
lines.push("| App | Route | Size | First Load JS | Budget | Status |");
lines.push("| --- | --- | ---: | ---: | ---: | --- |");
for (const entry of shared) {
	const budget = sharedBudget;
	lines.push(
		`| ${entry.app} | shared by all | - | ${fmt(entry.firstLoad)} | ${budget} kB | ${status(entry.firstLoad, budget)} |`,
	);
}
let over = 0;
let near = 0;
for (const entry of routes) {
	const budget = budgetFor(entry.app, entry.route);
	const state = status(entry.firstLoad, budget);
	if (state === "OVER") over += 1;
	if (state === "NEAR") near += 1;
	lines.push(
		`| ${entry.app} | ${entry.route} | ${fmt(entry.size)} | ${fmt(entry.firstLoad)} | ${budget} kB | ${state} |`,
	);
}
process.stdout.write(`${lines.join("\n")}\n`);
process.stdout.write(
	`${routes.length} routes: ${near} near budget, ${over} over budget.\n`,
);
if (over > 0) process.exit(1);
