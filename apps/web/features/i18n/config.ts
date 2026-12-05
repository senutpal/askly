import type { SupportedLanguage } from "@workspace/shared/types";

export const DEFAULT_LOCALE: SupportedLanguage = "en";
export const LOCALE_COOKIE = "askly_locale";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
export const LOCALE_HEADER = "x-askly-locale";
export const DOCUMENT_LOCALE_HEADER = "x-askly-document-locale";
export const LOCALE_PARAM = "lang";
export const LOCALE_QUERY_PARAMS = [LOCALE_PARAM, "locale"] as const;
