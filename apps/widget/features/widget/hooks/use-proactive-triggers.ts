"use client";

import {
	canFireProactive,
	DEFAULT_PROACTIVE_ACTION,
	isProactiveTriggerMatch,
	proactiveTriggerKey,
	recordProactiveFire,
} from "@workspace/shared/proactive";
import { useAtomValue, useSetAtom } from "jotai";
import { useCallback, useEffect, useRef } from "react";
import {
	organizationIdAtom,
	proactivePageTitleAtom,
	proactivePageUrlAtom,
	proactivePromptAtom,
	screenAtom,
	widgetSettingsAtom,
} from "../atoms/widget-atoms";
import { postToParent } from "../lib/widget-post-message";
import {
	loadProactiveState,
	proactiveStorageKey,
	saveProactiveState,
} from "../lib/widget-proactive";

const TICK_MS = 500;

export const useProactiveTriggers = (): void => {
	const widgetSettings = useAtomValue(widgetSettingsAtom);
	const organizationId = useAtomValue(organizationIdAtom);
	const embedPageUrl = useAtomValue(proactivePageUrlAtom);
	const embedPageTitle = useAtomValue(proactivePageTitleAtom);
	const activePrompt = useAtomValue(proactivePromptAtom);
	const setActivePrompt = useSetAtom(proactivePromptAtom);
	const setScreen = useSetAtom(screenAtom);

	const triggers = widgetSettings?.proactiveTriggers ?? [];

	const activeRef = useRef(activePrompt);
	activeRef.current = activePrompt;
	const pageEnteredAtRef = useRef(Date.now());

	const pageUrl =
		embedPageUrl || (typeof document !== "undefined" ? document.referrer : "");
	const pageTitle =
		embedPageTitle || (typeof document !== "undefined" ? document.title : "");

	const storageKey = proactiveStorageKey(organizationId);

	useEffect(() => {
		if (typeof pageUrl !== "string") return;
		pageEnteredAtRef.current = Date.now();
	}, [pageUrl]);

	const evaluate = useCallback(() => {
		if (activeRef.current) return;
		if (triggers.length === 0) return;
		const now = Date.now();
		const dwellMs = now - pageEnteredAtRef.current;
		const state = loadProactiveState(storageKey);
		for (let index = 0; index < triggers.length; index += 1) {
			const trigger = triggers[index];
			if (!trigger) continue;
			const message = trigger.message.trim();
			if (!message) continue;
			const key = proactiveTriggerKey(trigger, index);
			if (
				!isProactiveTriggerMatch(trigger, {
					pageUrl,
					pageTitle,
					dwellMs,
					nowMs: now,
				})
			) {
				continue;
			}
			if (!canFireProactive(trigger, key, state, now)) continue;
			saveProactiveState(storageKey, recordProactiveFire(state, key, now));
			const action = trigger.action ?? DEFAULT_PROACTIVE_ACTION;
			setActivePrompt({ key, message, action });
			postToParent("askly:open");
			if (action === "open-chat") setScreen("selection");
			return;
		}
	}, [triggers, pageUrl, pageTitle, storageKey, setActivePrompt, setScreen]);

	useEffect(() => {
		evaluate();
		const id = setInterval(evaluate, TICK_MS);
		return () => clearInterval(id);
	}, [evaluate]);
};
