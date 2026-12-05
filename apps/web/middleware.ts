import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { isLanguageSupported } from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
	DEFAULT_LOCALE,
	LOCALE_COOKIE,
	LOCALE_COOKIE_MAX_AGE,
	LOCALE_HEADER,
	LOCALE_QUERY_PARAMS,
} from "@/features/i18n/config";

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

const supportedLocale = (
	value: string | null | undefined,
): SupportedLanguage | null =>
	value && isLanguageSupported(value) ? value : null;

const queryLocale = (req: NextRequest): SupportedLanguage | null => {
	for (const param of LOCALE_QUERY_PARAMS) {
		const locale = supportedLocale(req.nextUrl.searchParams.get(param));

		if (locale) {
			return locale;
		}
	}

	return null;
};

const pathLocale = (pathname: string): SupportedLanguage | null => {
	const [root, segment] = pathname.split("/").filter(Boolean);

	if (root !== "help") {
		return null;
	}

	return supportedLocale(segment) ?? DEFAULT_LOCALE;
};

const requestLocale = (
	req: NextRequest,
	requestedLocale: SupportedLanguage | null,
): SupportedLanguage =>
	pathLocale(req.nextUrl.pathname) ??
	requestedLocale ??
	supportedLocale(req.cookies.get(LOCALE_COOKIE)?.value) ??
	DEFAULT_LOCALE;

const localeCookie = {
	path: "/",
	maxAge: LOCALE_COOKIE_MAX_AGE,
	sameSite: "lax" as const,
	httpOnly: true,
	secure: process.env.NODE_ENV === "production",
};

const persistQueryLocale = (
	response: NextResponse,
	requestedLocale: SupportedLanguage | null,
) => {
	if (requestedLocale) {
		response.cookies.set(LOCALE_COOKIE, requestedLocale, localeCookie);
	}

	return response;
};

const localeNextResponse = (
	req: NextRequest,
	locale: SupportedLanguage,
	requestedLocale: SupportedLanguage | null,
) => {
	const requestHeaders = new Headers(req.headers);
	requestHeaders.set(LOCALE_HEADER, locale);

	return persistQueryLocale(
		NextResponse.next({ request: { headers: requestHeaders } }),
		requestedLocale,
	);
};

export default clerkMiddleware(async (auth, req) => {
	const requestedLocale = queryLocale(req);
	const locale = requestLocale(req, requestedLocale);
	const { userId, orgId } = await auth();

	if (!isPublicRoute(req)) {
		if (!userId) {
			const homeUrl = new URL("/", req.url);
			return persistQueryLocale(
				NextResponse.redirect(homeUrl),
				requestedLocale,
			);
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

		return persistQueryLocale(
			NextResponse.redirect(orgSelection),
			requestedLocale,
		);
	}

	return localeNextResponse(req, locale, requestedLocale);
});

export const config = {
	matcher: [
		"/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
		"/(api|trpc)(.*)",
	],
};
