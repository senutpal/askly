import type { SupportedLanguage } from "@workspace/shared/types";
import type { HelpCenterCopy } from "./copy.types";
import { bn } from "./locales/bn";
import { en } from "./locales/en";
import { gu } from "./locales/gu";
import { hi } from "./locales/hi";
import { kn } from "./locales/kn";
import { ml } from "./locales/ml";
import { mr } from "./locales/mr";
import { or } from "./locales/or";
import { pa } from "./locales/pa";
import { ta } from "./locales/ta";
import { te } from "./locales/te";

export type { HelpCenterCopy } from "./copy.types";

export const HELP_CENTER_COPY: Record<SupportedLanguage, HelpCenterCopy> = {
	en,
	hi,
	ta,
	te,
	mr,
	bn,
	gu,
	kn,
	ml,
	pa,
	or,
};

export const getHelpCenterCopy = (locale: SupportedLanguage): HelpCenterCopy =>
	HELP_CENTER_COPY[locale];
