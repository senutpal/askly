import { isLanguageSupported } from "@workspace/shared/config/languages";
import type { SupportedLanguage } from "@workspace/shared/types";
import { DEFAULT_LOCALE } from "./config";

export const pathLocale = (pathname: string): SupportedLanguage | null => {
	const [root, segment] = pathname.split("/").filter(Boolean);

	if (root !== "help") {
		return null;
	}

	return segment && isLanguageSupported(segment) ? segment : DEFAULT_LOCALE;
};

export const documentLocale = (pathname: string): SupportedLanguage =>
	pathLocale(pathname) ?? DEFAULT_LOCALE;
