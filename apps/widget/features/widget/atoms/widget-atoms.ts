import type { Doc, Id } from "@workspace/backend/types";
import type { ProactivePrompt } from "@workspace/shared/proactive";
import { atom } from "jotai";
import { atomFamily, atomWithStorage } from "jotai/utils";
import { CONTACT_SESSION_KEY } from "../constants";
import type { WidgetScreen } from "../types";

export const screenAtom = atom<WidgetScreen>("loading");

export const trustReturnScreenAtom = atom<WidgetScreen>("selection");

export const organizationIdAtom = atom<string | null>(null);

export const contactSessionIdAtomFamily = atomFamily((organizationId: string) =>
	atomWithStorage<Id<"contactSessions"> | null>(
		`${CONTACT_SESSION_KEY}_${organizationId}`,
		null,
	),
);

export const challengeTokenAtom = atom<string | null>(null);

export const errorMessageAtom = atom<string | null>(null);
export const loadingMessageAtom = atom<string | null>(null);
export const widgetOpenAtom = atom(true);
export const conversationIdAtom = atom<Id<"conversations"> | null>(null);

export const widgetSettingsAtom = atom<Doc<"widgetSettings"> | null>(null);

export const proactivePageUrlAtom = atom<string>("");
export const proactivePageTitleAtom = atom<string>("");
export const proactivePromptAtom = atom<ProactivePrompt | null>(null);

export const vapiSecretsAtom = atom<{ publicApiKey: string } | null>(null);
export const hasVapiSecretsAtom = atom((get) => get(vapiSecretsAtom) !== null);
