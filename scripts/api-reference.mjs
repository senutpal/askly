#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], {
	encoding: "utf8",
}).trim();
const publicDir = join(root, "packages/backend/convex/public");
const manifestPath = join(
	root,
	"apps/web/features/docs/config/api-reference.generated.json",
);
const copyPath = join(
	root,
	"apps/web/features/docs/config/api-reference-copy.ts",
);
const functionKinds = new Set(["action", "mutation", "query"]);

const friendlyTypes = {
	"v.boolean()": "boolean",
	"v.number()": "number",
	"v.string()": "string",
	contactSessionMetadataValidator: "ContactSessionMetadata",
	csatAnswerValueValidator: '"up" | "down"',
	csatHandoffValueValidator: "1 | 2 | 3 | 4 | 5",
	paginationOptsValidator: "PaginationOptions",
	pedagogyValidator: '"simpler" | "steps" | "define"',
};

const hasExportModifier = (node) =>
	node.modifiers?.some(
		(modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
	) ?? false;

const readPropertyName = (node) => {
	if (ts.isIdentifier(node) || ts.isStringLiteral(node)) return node.text;
	return null;
};

const describeValidator = (text) => {
	const trimmed = text.trim();
	const optionalMatch = /^v\.optional\(([\s\S]+)\)$/.exec(trimmed);
	const inner = optionalMatch ? optionalMatch[1].trim() : trimmed;
	const idMatch = /^v\.id\("([^"]+)"\)$/.exec(inner);
	const friendly =
		friendlyTypes[inner] ??
		(idMatch ? `Id<"${idMatch[1]}">` : inner.replace(/Validator$/, ""));
	return { optional: Boolean(optionalMatch), type: friendly };
};

const readArgs = (config, sourceFile) => {
	for (const property of config.properties) {
		if (!ts.isPropertyAssignment(property)) continue;
		if (readPropertyName(property.name) !== "args") continue;
		if (!ts.isObjectLiteralExpression(property.initializer)) return [];
		return property.initializer.properties.flatMap((entry) => {
			if (!ts.isPropertyAssignment(entry)) return [];
			const name = readPropertyName(entry.name);
			if (!name) return [];
			const { optional, type } = describeValidator(
				entry.initializer.getText(sourceFile),
			);
			return [{ name, optional, type }];
		});
	}
	return [];
};

const buildManifest = () => {
	const endpoints = [];
	for (const file of readdirSync(publicDir)
		.filter(
			(name) =>
				name.endsWith(".ts") &&
				!name.endsWith(".test.ts") &&
				!name.endsWith(".spec.ts"),
		)
		.sort()) {
		const moduleName = file.slice(0, -3);
		const contents = readFileSync(join(publicDir, file), "utf8");
		const sourceFile = ts.createSourceFile(
			file,
			contents,
			ts.ScriptTarget.Latest,
			true,
			ts.ScriptKind.TS,
		);
		for (const statement of sourceFile.statements) {
			if (!ts.isVariableStatement(statement) || !hasExportModifier(statement))
				continue;
			for (const declaration of statement.declarationList.declarations) {
				if (!ts.isIdentifier(declaration.name)) continue;
				const initializer = declaration.initializer;
				if (!initializer || !ts.isCallExpression(initializer)) continue;
				if (!ts.isIdentifier(initializer.expression)) continue;
				const kind = initializer.expression.text;
				if (!functionKinds.has(kind)) continue;
				const config = initializer.arguments[0];
				if (!config || !ts.isObjectLiteralExpression(config)) continue;
				endpoints.push({
					args: readArgs(config, sourceFile),
					kind,
					path: `${moduleName}.${declaration.name.text}`,
				});
			}
		}
	}
	return endpoints.sort((left, right) => left.path.localeCompare(right.path));
};

const renderManifest = (endpoints) =>
	`${JSON.stringify(endpoints, null, "\t")}\n`;

const documentedFiles = () =>
	execFileSync(
		"git",
		[
			"ls-files",
			"-z",
			"--cached",
			"--others",
			"--exclude-standard",
			"--",
			"*.md",
			"*.mdx",
			"*.ts",
			"*.tsx",
		],
		{ cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
	)
		.split("\0")
		.filter(Boolean)
		.filter(
			(file) => !file.includes("_generated") && !file.includes("node_modules"),
		);

const checkGenerated = (expected) => {
	let current = "";
	try {
		current = readFileSync(manifestPath, "utf8");
	} catch {
		return [`Missing ${manifestPath}. Run pnpm generate:api-reference.`];
	}
	if (current === expected) return [];
	return ["Generated API reference is stale. Run pnpm generate:api-reference."];
};

const checkReferences = (endpoints) => {
	const known = new Set(endpoints.map((endpoint) => endpoint.path));
	const pattern = /\bapi\.public\.([A-Za-z0-9_]+)\.([A-Za-z0-9_]+)/g;
	const failures = [];
	for (const file of documentedFiles()) {
		if (!existsSync(join(root, file))) continue;
		const contents = readFileSync(join(root, file), "utf8");
		for (const match of contents.matchAll(pattern)) {
			const path = `${match[1]}.${match[2]}`;
			if (known.has(path)) continue;
			const line = contents.slice(0, match.index).split("\n").length;
			failures.push(
				`${file}:${line} references api.public.${path}, which is not an exported public Convex function.`,
			);
		}
	}
	return failures;
};

const unwrapExpression = (node) =>
	node && ts.isAsExpression(node) ? node.expression : node;

const readStringArray = (sourceFile, variableName) => {
	for (const statement of sourceFile.statements) {
		if (!ts.isVariableStatement(statement)) continue;
		for (const declaration of statement.declarationList.declarations) {
			if (!ts.isIdentifier(declaration.name)) continue;
			if (declaration.name.text !== variableName) continue;
			const initializer = unwrapExpression(declaration.initializer);
			if (!initializer || !ts.isArrayLiteralExpression(initializer)) return [];
			return initializer.elements.flatMap((element) => {
				const value = unwrapExpression(element);
				return value && ts.isStringLiteral(value) ? [value.text] : [];
			});
		}
	}
	return [];
};

const readObjectKeys = (sourceFile, variableName) => {
	for (const statement of sourceFile.statements) {
		if (!ts.isVariableStatement(statement)) continue;
		for (const declaration of statement.declarationList.declarations) {
			if (!ts.isIdentifier(declaration.name)) continue;
			if (declaration.name.text !== variableName) continue;
			const initializer = unwrapExpression(declaration.initializer);
			if (!initializer || !ts.isObjectLiteralExpression(initializer)) return [];
			return initializer.properties.flatMap((property) => {
				if (!ts.isPropertyAssignment(property)) return [];
				const name = readPropertyName(property.name);
				return name ? [name] : [];
			});
		}
	}
	return [];
};

const readDocumentedApi = () => {
	const sourceFile = ts.createSourceFile(
		"api-reference-copy.ts",
		readFileSync(copyPath, "utf8"),
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TS,
	);
	return {
		moduleOrder: readStringArray(sourceFile, "apiModuleOrder"),
		endpointKeys: readObjectKeys(sourceFile, "apiEndpointCopy"),
	};
};

const checkCopy = (endpoints) => {
	const { moduleOrder, endpointKeys } = readDocumentedApi();
	const modules = [...new Set(endpoints.map(({ path }) => path.split(".")[0]))];
	const known = new Set(endpoints.map(({ path }) => path));
	const listed = new Set(endpointKeys);
	const failures = [];
	for (const module of modules) {
		if (!moduleOrder.includes(module)) {
			failures.push(`${module} is missing from apiModuleOrder in ${copyPath}.`);
		}
	}
	for (const module of moduleOrder) {
		if (!modules.includes(module)) {
			failures.push(
				`${module} is listed in apiModuleOrder but has no public Convex functions.`,
			);
		}
	}
	for (const path of known) {
		if (!listed.has(path)) {
			failures.push(`${path} is missing from apiEndpointCopy in ${copyPath}.`);
		}
	}
	for (const path of listed) {
		if (!known.has(path)) {
			failures.push(
				`${path} is listed in apiEndpointCopy but is not a public Convex function.`,
			);
		}
	}
	return failures;
};

const endpoints = buildManifest();
const expected = renderManifest(endpoints);

if (process.argv.includes("--write")) {
	writeFileSync(manifestPath, expected);
	process.stdout.write(
		`API reference manifest written: ${endpoints.length} public functions.\n`,
	);
} else {
	const failures = [
		...checkGenerated(expected),
		...checkReferences(endpoints),
		...checkCopy(endpoints),
	];
	if (failures.length > 0) {
		process.stderr.write("API reference guard failed:\n");
		for (const failure of failures) process.stderr.write(`  - ${failure}\n`);
		process.exit(1);
	}
	process.stdout.write(
		`API reference guard passed: ${endpoints.length} public functions, documented API names match Convex exports.\n`,
	);
}
