import { PUBLIC_APP_ORIGIN } from "@workspace/shared/config/urls";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
	return {
		rules: {
			userAgent: "*",
			allow: ["/", "/help"],
			disallow: [
				"/conversations/",
				"/customization",
				"/files",
				"/integrations",
				"/org-selection/",
				"/plugins/",
			],
		},
		sitemap: `${PUBLIC_APP_ORIGIN}/sitemap.xml`,
	};
}
