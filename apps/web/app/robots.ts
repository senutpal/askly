import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
	return {
		rules: [
			{
				userAgent: "*",
				allow: ["/", "/docs/", "/help/", "/privacy", "/terms", "/changelog"],
				disallow: [
					"/api/",
					"/conversations/",
					"/customization",
					"/files",
					"/integrations",
					"/org-selection/",
					"/plugins/",
				],
			},
		],
		host: PUBLIC_APP_ORIGIN,
		sitemap: `${PUBLIC_APP_ORIGIN}/sitemap.xml`,
	};
}
