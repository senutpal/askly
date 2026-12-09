import { getLanguageCodes } from "@workspace/shared/config/languages";
import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { MetadataRoute } from "next";

const PUBLIC_ROUTES = [
	{ path: "/", priority: 1 },
	{ path: "/help", priority: 0.8 },
	{ path: "/docs", priority: 0.9 },
	{ path: "/docs/introduction", priority: 0.8 },
	{ path: "/docs/features", priority: 0.8 },
	{ path: "/docs/quick-start", priority: 0.8 },
	{ path: "/docs/setup", priority: 0.7 },
	{ path: "/docs/deployment", priority: 0.7 },
	{ path: "/docs/integration", priority: 0.7 },
	{ path: "/docs/customization", priority: 0.7 },
	{ path: "/docs/architecture", priority: 0.6 },
	{ path: "/docs/usage-guide", priority: 0.6 },
	{ path: "/docs/api-reference", priority: 0.6 },
	{ path: "/docs/troubleshooting", priority: 0.5 },
	{ path: "/docs/contributing", priority: 0.5 },
	{ path: "/privacy", priority: 0.4 },
	{ path: "/terms", priority: 0.4 },
	{ path: "/changelog", priority: 0.5 },
] as const;

const HELP_LOCALE_ROUTES = getLanguageCodes().map((locale) => ({
	path: `/help/${locale}`,
	priority: 0.7,
}));

export default function sitemap(): MetadataRoute.Sitemap {
	const lastModified = new Date();

	return [...PUBLIC_ROUTES, ...HELP_LOCALE_ROUTES].map(
		({ path, priority }) => ({
			url: `${PUBLIC_APP_ORIGIN}${path}`,
			lastModified,
			changeFrequency:
				path === "/" || path.startsWith("/help") ? "weekly" : "monthly",
			priority,
		}),
	);
}
