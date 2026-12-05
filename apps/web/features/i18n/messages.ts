import type { SupportedLanguage } from "@workspace/shared/types";
import bn from "./locales/bn.json";
import en from "./locales/en.json";
import gu from "./locales/gu.json";
import hi from "./locales/hi.json";
import kn from "./locales/kn.json";
import ml from "./locales/ml.json";
import mr from "./locales/mr.json";
import or from "./locales/or.json";
import pa from "./locales/pa.json";
import ta from "./locales/ta.json";
import te from "./locales/te.json";

export type UiMessages = typeof en;
export type LandingNavMessages = UiMessages["landing"]["nav"];
export type LandingFooterMessages = UiMessages["landing"]["footer"];

export const UI_MESSAGES: Record<SupportedLanguage, UiMessages> = {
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

export const getUiMessages = (locale: SupportedLanguage): UiMessages =>
	UI_MESSAGES[locale];
