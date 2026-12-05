import { isLanguageSupported } from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";
import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_HEADER } from "./config";

export const getRequestLocale = async (): Promise<SupportedLanguage> => {
	const headerLocale = (await headers()).get(LOCALE_HEADER);

	if (headerLocale && isLanguageSupported(headerLocale)) {
		return headerLocale;
	}

	const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;

	if (cookieLocale && isLanguageSupported(cookieLocale)) {
		return cookieLocale;
	}

	return DEFAULT_LOCALE;
};
