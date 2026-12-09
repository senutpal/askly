const githubBlobBase = "https://github.com/senutpal/askly/blob/main";

const routeByFile: Record<string, string> = {
	"api-reference.md": "/docs/api-reference",
	"architecture.md": "/docs/architecture",
	"contributing.md": "/docs/contributing",
	"customization.md": "/docs/customization",
	"deployment.md": "/docs/deployment",
	"environment.md": "/docs/setup#environment-variables",
	"features.md": "/docs/features",
	"index.md": "/docs",
	"integration.md": "/docs/integration",
	"introduction.md": "/docs/introduction",
	"quick-start.md": "/docs/quick-start",
	"setup.md": "/docs/setup",
	"troubleshooting.md": "/docs/troubleshooting",
	"usage-guide.md": "/docs/usage-guide",
};

const routeByLowerName = new Map(
	Object.entries(routeByFile).map(([file, route]) => [
		file.toLowerCase(),
		route,
	]),
);

const normalizePath = (value: string): string =>
	value
		.replace(/^(\.\.\/)+/, "")
		.replace(/^\.\//, "")
		.replace(/^\/+/, "");

export const resolveDocHref = (href: string): string => {
	if (/^(https?:|mailto:|#|\/)/.test(href)) return href;
	const [rawPath = "", hash] = href.split("#");
	const path = normalizePath(rawPath);
	if (path.length === 0) return href;
	const name = path.split("/").pop() ?? path;
	const route = routeByLowerName.get(name.toLowerCase());
	const suffix = hash ? `#${hash}` : "";
	if (route) {
		const [routePath = "", routeHash = ""] = route.split("#");
		const targetHash = hash || routeHash;
		return targetHash ? `${routePath}#${targetHash}` : routePath;
	}
	return `${githubBlobBase}/${path}${suffix}`;
};
