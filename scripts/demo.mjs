#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderPreview } from "./demo/render.mjs";
import seed from "./demo/seed.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, "..", ".demo");
const outFile = resolve(outDir, "preview.html");

const KEY_ENV_VARS = [
	"NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
	"CLERK_SECRET_KEY",
	"NEXT_PUBLIC_CONVEX_URL",
	"CONVEX_DEPLOYMENT",
	"CONVEX_DEPLOY_KEY",
	"GOOGLE_GENERATIVE_AI_API_KEY",
	"OPENAI_API_KEY",
	"ANTHROPIC_API_KEY",
	"MASTER_KEY",
];

for (const name of KEY_ENV_VARS) delete process.env[name];

const html = renderPreview(seed);

mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, html, "utf8");

const args = new Set(process.argv.slice(2));

if (args.has("--out") || args.has("--no-serve")) {
	process.stdout.write(`Seeded preview written to ${outFile}\n`);
	process.exit(0);
}

const port = Number.parseInt(process.env.PORT ?? "4173", 10);
const host = process.env.HOST ?? "127.0.0.1";

const server = createServer((_req, res) => {
	res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
	res.end(html);
});

server.listen(port, host, () => {
	const url = `http://${host}:${port}`;
	process.stdout.write(
		[
			"Askly zero-key seeded preview",
			`  URL:      ${url}`,
			`  Static:   ${outFile}`,
			"  No API keys required. No production data touched.",
			"  Stop with Ctrl+C.",
			"",
		].join("\n"),
	);
});
