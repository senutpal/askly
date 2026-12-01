import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
	"/",
	"/help(.*)",
	"/docs(.*)",
	"/api/health",
	"/robots.txt",
	"/sitemap.xml",
]);

const isOrgFreeRoute = createRouteMatcher([
	"/org-selection(.*)",
	"/",
	"/help(.*)",
	"/docs(.*)",
	"/api/health",
	"/robots.txt",
	"/sitemap.xml",
]);

export default clerkMiddleware(async (auth, req) => {
	const { userId, orgId } = await auth();

	if (!isPublicRoute(req)) {
		if (!userId) {
			const homeUrl = new URL("/", req.url);
			return NextResponse.redirect(homeUrl);
		}
	}

	if (userId && !orgId && !isOrgFreeRoute(req)) {
		const searchParams = new URLSearchParams({
			redirectUrl: req.url,
		});

		const orgSelection = new URL(
			`/org-selection?${searchParams.toString()}`,
			req.url,
		);

		return NextResponse.redirect(orgSelection);
	}
});

export const config = {
	matcher: [
		"/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
		"/(api|trpc)(.*)",
	],
};
